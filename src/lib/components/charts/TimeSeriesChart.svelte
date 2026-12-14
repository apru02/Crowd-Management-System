<!--
  Time-series chart for evenly spaced buckets (hourly or daily).

  Views: area · line · bar, optionally stacked or normalised to 100%.
  Extras: a muted comparison series (previous period), a dashed reference line
  (e.g. period average), a direct label on the peak.

  Interaction (see dataviz guidelines): the crosshair snaps to the nearest
  bucket and one tooltip lists every series; bars lift on hover; arrow keys
  move the crosshair when the chart has focus. Tooltips never gate data —
  every chart also has a table view.
-->
<script lang="ts" module>
  export interface Series {
    key: string
    label: string
    /** CSS colour, usually var(--color-chart-N) */
    color: string
    values: (number | null)[]
  }
  export type ChartView = 'area' | 'line' | 'bar'
</script>

<script lang="ts">
  import { scaleLinear } from 'd3-scale'
  import { area as d3area, curveMonotoneX, line as d3line } from 'd3-shape'
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import { untrack, type Snippet } from 'svelte'
  import { localHour } from '$lib/time'

  interface Props {
    /** Bucket start times (UTC ms). */
    x: number[]
    series: Series[]
    view?: ChartView
    stacked?: boolean
    /** Normalise stacks to shares of 100%. Implies stacked. */
    percent?: boolean
    compare?: { label: string; values: (number | null)[] } | null
    reference?: { label: string; value: number } | null
    markPeak?: boolean
    granularity: 'hour' | 'day'
    tz: string
    formatTick: (ts: number) => string
    formatTitle: (ts: number) => string
    formatValue: (v: number) => string
    formatAxis?: (v: number) => string
    height?: number
    /** Holding the previous render while new data loads. */
    dim?: boolean
    ariaLabel: string
    empty?: Snippet
  }

  let {
    x,
    series,
    view = 'area',
    stacked = false,
    percent = false,
    compare = null,
    reference = null,
    markPeak = false,
    granularity,
    tz,
    formatTick,
    formatTitle,
    formatValue,
    formatAxis = formatValue,
    height = 280,
    dim = false,
    ariaLabel,
    empty,
  }: Props = $props()

  const uid = $props.id()
  let width = $state(0)
  let hover = $state<number | null>(null)
  let focused = $state(false)

  const isStacked = $derived(stacked || percent)
  const n = $derived(x.length)

  // ───────── data → display values ─────────
  const raw = $derived(series.map((s) => x.map((_, i) => s.values[i] ?? 0)))
  const totals = $derived(x.map((_, i) => raw.reduce((sum, row) => sum + row[i], 0)))
  const shown = $derived(percent ? raw.map((row) => row.map((v, i) => (totals[i] ? v / totals[i] : 0))) : raw)
  const compareVals = $derived(compare ? x.map((_, i) => compare.values[i] ?? 0) : [])

  const hasData = $derived(totals.some((t) => t > 0) || compareVals.some((v) => v > 0))

  const targetMax = $derived.by(() => {
    if (percent) return 1
    const peaks = [
      isStacked ? Math.max(0, ...totals) : Math.max(0, ...raw.flat()),
      Math.max(0, ...compareVals),
      reference?.value ?? 0,
    ]
    const m = Math.max(...peaks)
    return (scaleLinear().domain([0, m || 1]).nice(4).domain()[1] as number) || 1
  })

  // ───────── animation ─────────
  type Frame = { m: number[][]; c: number[]; max: number }
  const shapeOf = () => `${n}|${series.length}|${isStacked}|${percent}|${compareVals.length}`
  const zeroFrame = (f: Frame): Frame => ({ m: f.m.map((r) => r.map(() => 0)), c: f.c.map(() => 0), max: f.max })

  const target = $derived<Frame>({ m: shown, c: compareVals, max: targetMax })
  const tween = new Tween<Frame>(
    untrack(() => zeroFrame(target)),
    { duration: 600, easing: cubicOut },
  )
  let lastShape = untrack(shapeOf)

  $effect(() => {
    const t = target
    const shape = shapeOf()
    if (shape !== lastShape) {
      // Different shape can't interpolate: grow from zero instead.
      lastShape = shape
      tween.set(zeroFrame(t), { duration: 0 })
    }
    tween.set(t)
  })

  // ───────── geometry ─────────
  const yTicks = $derived(scaleLinear().domain([0, targetMax]).ticks(4))
  const marginLeft = $derived(Math.max(28, Math.max(...yTicks.map((t) => formatAxis(t).length)) * 6.6 + 14))
  const margin = $derived({ top: 18, right: 14, bottom: 30, left: marginLeft })
  const innerW = $derived(Math.max(0, width - margin.left - margin.right))
  const innerH = $derived(height - margin.top - margin.bottom)
  const step = $derived(n ? innerW / n : 0)
  const cx = (i: number) => margin.left + (i + 0.5) * step
  const y = $derived(scaleLinear().domain([0, tween.current.max || 1]).range([margin.top + innerH, margin.top]))
  const baseY = $derived(margin.top + innerH)

  // Stacked layers: [y0, y1] per series per bucket
  const layers = $derived.by(() => {
    const m = tween.current.m
    if (!isStacked) return m.map((row) => row.map((v) => [0, v] as [number, number]))
    const acc = new Array(n).fill(0)
    return m.map((row) =>
      row.map((v, i) => {
        const y0 = acc[i]
        acc[i] += v
        return [y0, acc[i]] as [number, number]
      }),
    )
  })

  const lineGen = $derived(
    d3line<number>()
      .x((_, i) => cx(i))
      .y((v) => y(v))
      .curve(curveMonotoneX),
  )
  const areaGen = $derived(
    d3area<[number, number]>()
      .x((_, i) => cx(i))
      .y0((d) => y(d[0]))
      .y1((d) => y(d[1]))
      .curve(curveMonotoneX),
  )

  // Bars
  const k = $derived(series.length)
  const grouped = $derived(view === 'bar' && !isStacked && k > 1)
  const barW = $derived(
    grouped ? Math.max(1, Math.min(12, (step * 0.74 - 2 * (k - 1)) / k)) : Math.max(1, Math.min(24, step * 0.62)),
  )

  function barPath(x0: number, top: number, w: number, h: number, round: boolean) {
    if (h <= 0.5 || w <= 0) return ''
    const r = round ? Math.min(4, w / 2, h) : 0
    const b = top + h
    if (!r) return `M${x0},${b}V${top}H${x0 + w}V${b}Z`
    return `M${x0},${b}V${top + r}A${r},${r} 0 0 1 ${x0 + r},${top}H${x0 + w - r}A${r},${r} 0 0 1 ${x0 + w},${top + r}V${b}Z`
  }

  type Bar = { d: string; color: string; i: number }
  const bars = $derived.by<Bar[]>(() => {
    if (view !== 'bar' || !step) return []
    const out: Bar[] = []
    for (let i = 0; i < n; i++) {
      if (grouped) {
        const groupW = barW * k + 2 * (k - 1)
        layers.forEach((row, s) => {
          const v = row[i][1]
          const x0 = cx(i) - groupW / 2 + s * (barW + 2)
          out.push({ d: barPath(x0, y(v), barW, baseY - y(v), true), color: series[s].color, i })
        })
      } else {
        // top-most non-empty segment gets the rounded end; others are separated by a 2px gap
        let topSeg = -1
        layers.forEach((row, s) => {
          if (row[i][1] - row[i][0] > 0) topSeg = s
        })
        let prevHasHeight = false
        layers.forEach((row, s) => {
          const [y0, y1] = row[i]
          if (y1 - y0 <= 0) return
          const top = y(y1)
          let h = y(y0) - top
          if (prevHasHeight) h -= 2
          prevHasHeight = true
          out.push({ d: barPath(cx(i) - barW / 2, top, barW, h, s === topSeg), color: series[s].color, i })
        })
      }
    }
    return out
  })

  // X ticks aligned to local clock (every N hours / days)
  const ticks = $derived.by(() => {
    if (!n || !innerW) return [] as number[]
    const maxLabels = Math.max(2, Math.floor(innerW / 60))
    if (granularity === 'day') {
      const every = [1, 2, 3, 7, 14, 28].find((e) => Math.ceil(n / e) <= maxLabels) ?? Math.ceil(n / maxLabels)
      return x.map((_, i) => i).filter((i) => i % every === 0)
    }
    const every = [1, 2, 3, 4, 6, 12, 24, 48, 72, 168].find((e) => n / e <= maxLabels) ?? 168
    let dayCount = -1
    return x
      .map((ts, i) => ({ i, h: localHour(ts, tz) }))
      .filter(({ h }) => {
        if (h === 0) dayCount++
        if (every < 24) return h % every === 0
        return h === 0 && dayCount % (every / 24) === 0
      })
      .map(({ i }) => i)
  })

  // Peak (on target data, so the label doesn't wobble while animating)
  const peak = $derived.by(() => {
    if (!markPeak || percent || !hasData) return null
    const vals = isStacked ? totals : raw[0] ?? []
    let best = -1
    vals.forEach((v, i) => {
      if (best < 0 || v > vals[best]) best = i
    })
    return best >= 0 && vals[best] > 0 ? { i: best, value: vals[best] } : null
  })

  // ───────── interaction ─────────
  function indexAt(clientX: number, el: Element) {
    const rect = el.getBoundingClientRect()
    const px = ((clientX - rect.left) / rect.width) * width
    return Math.max(0, Math.min(n - 1, Math.floor((px - margin.left) / step)))
  }

  function onpointermove(e: PointerEvent) {
    if (!n || !step) return
    hover = indexAt(e.clientX, e.currentTarget as Element)
  }

  function onkeydown(e: KeyboardEvent) {
    if (!n) return
    const cur = hover ?? n - 1
    const next =
      e.key === 'ArrowRight' ? Math.min(n - 1, cur + 1)
      : e.key === 'ArrowLeft' ? Math.max(0, cur - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? n - 1
      : null
    if (next === null) {
      if (e.key === 'Escape') hover = null
      return
    }
    e.preventDefault()
    hover = next
  }

  const tip = $derived.by(() => {
    if (hover === null || hover >= n) return null
    const i = hover
    const rows = series.map((s, si) => ({
      key: s.key,
      label: s.label,
      color: s.color,
      value: raw[si][i],
      share: totals[i] ? raw[si][i] / totals[i] : 0,
    }))
    if (isStacked) rows.reverse() // top of the stack first
    const total = isStacked && !percent && series.length > 1 ? totals[i] : null
    const cmp = compare ? { label: compare.label, value: compareVals[i] } : null
    const left = cx(i)
    const flip = left + 16 + 220 > width
    return { i, title: formatTitle(x[i]), rows, total, cmp, left, flip }
  })

  const showDots = $derived(view !== 'bar')

  // Spoken summary of the focused bucket (arrow keys move it).
  const valueText = $derived(
    tip
      ? `${tip.title}: ${tip.rows.map((r) => `${r.label} ${percent ? Math.round(r.share * 100) + '%' : formatValue(r.value)}`).join(', ')}${tip.cmp ? `; ${tip.cmp.label} ${formatValue(tip.cmp.value)}` : ''}`
      : 'Use left and right arrow keys to read values',
  )
</script>

<div
  class="relative outline-none select-none"
  bind:clientWidth={width}
  style="height:{height}px"
  role="slider"
  aria-roledescription="chart"
  aria-label={ariaLabel}
  aria-valuemin={0}
  aria-valuemax={Math.max(0, n - 1)}
  aria-valuenow={hover ?? Math.max(0, n - 1)}
  aria-valuetext={valueText}
  tabindex="0"
  onfocus={() => {
    focused = true
    hover ??= n ? n - 1 : null
  }}
  onblur={() => {
    focused = false
    hover = null
  }}
  {onkeydown}
>
  {#if width > 0}
    <svg
      {width}
      {height}
      class={['block overflow-visible transition-opacity duration-300', dim && 'opacity-50']}
      role="img"
      aria-hidden="true"
      onpointermove={onpointermove}
      onpointerleave={() => !focused && (hover = null)}
    >
      <defs>
        {#each series as s, si (s.key)}
          <linearGradient id="g-{uid}-{si}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color={s.color} stop-opacity={isStacked ? 0.28 : 0.2} />
            <stop offset="1" stop-color={s.color} stop-opacity={isStacked ? 0.12 : 0.01} />
          </linearGradient>
        {/each}
      </defs>

      <!-- grid + y axis -->
      {#each yTicks as t (t)}
        <line x1={margin.left} x2={width - margin.right} y1={y(t)} y2={y(t)} stroke="var(--color-chart-grid)" stroke-width="1" shape-rendering="crispEdges" />
        <text x={margin.left - 10} y={y(t)} dy="0.32em" text-anchor="end" class="fill-(--color-chart-axis) text-[11px] tabular-nums">{formatAxis(t)}</text>
      {/each}

      <!-- x axis labels -->
      {#each ticks as i (i)}
        {@const px = cx(i)}
        <text
          x={px}
          y={height - 8}
          text-anchor={px < margin.left + 18 ? 'start' : px > width - margin.right - 18 ? 'end' : 'middle'}
          class="fill-(--color-chart-axis) text-[11px] tabular-nums">{formatTick(x[i])}</text
        >
      {/each}

      {#if hasData}
        <!-- hovered column wash -->
        {#if tip && view === 'bar'}
          <rect x={cx(tip.i) - step / 2} y={margin.top} width={step} height={innerH} fill="var(--color-fg)" opacity="0.04" rx="4" />
        {/if}

        <!-- bars -->
        {#each bars as b, bi (bi)}
          <path d={b.d} fill={b.color} opacity={tip && tip.i !== b.i ? 0.45 : 1} class="transition-opacity duration-150" />
        {/each}

        <!-- reference line: over bars, under lines -->
        {#if reference && reference.value > 0}
          {@const ry = y(reference.value)}
          <line x1={margin.left} x2={width - margin.right} y1={ry} y2={ry} stroke="var(--color-fg-muted)" stroke-width="1.5" stroke-dasharray="6 4" opacity="0.8" />

        {/if}

        <!-- comparison series (previous period): muted, behind current data -->
        {#if compare && tween.current.c.length}
          <path d={lineGen(tween.current.c) ?? ''} fill="none" stroke="var(--color-chart-6)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" opacity="0.9" />
        {/if}

        {#if view === 'area'}
          {#each layers as layer, si (series[si]?.key ?? si)}
            <path d={areaGen(layer) ?? ''} fill="url(#g-{uid}-{si})" />
          {/each}
        {/if}

        {#if view !== 'bar'}
          {#each layers as layer, si (series[si]?.key ?? si)}
            <path
              d={lineGen(layer.map((d) => d[1])) ?? ''}
              fill="none"
              stroke={series[si].color}
              stroke-width="2"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
          {/each}
        {/if}

        <!-- reference label: drawn above the data so lines never cross it -->
        {#if reference && reference.value > 0}
          {@const ry = y(reference.value)}
          <text x={width - margin.right} y={ry - 6} text-anchor="end" class="halo fill-(--color-fg-muted) text-[11px] font-medium tabular-nums">
            {reference.label} · {formatValue(reference.value)}
          </text>
        {/if}

        <!-- peak label -->
        {#if peak && !tip}
          {@const py = y(peak.value)}
          {@const px = cx(peak.i)}
          {@const below = py < margin.top + 22}
          {#if view !== 'bar'}
            <circle cx={px} cy={py} r="4" fill={series[0]?.color} stroke="var(--color-surface)" stroke-width="2" />
          {/if}
          <text
            x={Math.min(Math.max(px, margin.left + 40), width - margin.right - 40)}
            y={below ? py + 20 : py - 10}
            text-anchor="middle"
            class="halo fill-(--color-fg) text-[11px] font-semibold tabular-nums"
          >
            Peak {formatValue(peak.value)}
          </text>
        {/if}

        <!-- crosshair -->
        {#if tip}
          {#if view !== 'bar'}
            <line x1={tip.left} x2={tip.left} y1={margin.top} y2={baseY} stroke="var(--color-fg-subtle)" stroke-width="1" opacity="0.6" />
          {/if}
          {#if showDots}
            {#if compare && tween.current.c.length}
              <circle cx={tip.left} cy={y(tween.current.c[tip.i])} r="4" fill="var(--color-chart-6)" stroke="var(--color-surface)" stroke-width="2" />
            {/if}
            {#each layers as layer, si (series[si]?.key ?? si)}
              <circle cx={tip.left} cy={y(layer[tip.i][1])} r="4.5" fill={series[si].color} stroke="var(--color-surface)" stroke-width="2" />
            {/each}
          {/if}
        {/if}
      {/if}

      <!-- baseline -->
      <line x1={margin.left} x2={width - margin.right} y1={baseY} y2={baseY} stroke="var(--color-line-strong)" stroke-width="1" shape-rendering="crispEdges" />
    </svg>

    {#if !hasData && !dim}
      <div class="absolute inset-0 flex items-center justify-center" style="padding-left:{margin.left}px; padding-bottom:{margin.bottom}px">
        {#if empty}{@render empty()}{:else}<p class="text-body-sm text-fg-subtle">No data for this period</p>{/if}
      </div>
    {/if}

    {#if tip && hasData}
      <div
        class="pointer-events-none absolute top-2 z-10 min-w-44 rounded-md border border-line bg-surface-raised/95 px-3 py-2.5 shadow-md backdrop-blur-sm"
        style={tip.flip ? `right:${width - tip.left + 14}px` : `left:${tip.left + 14}px`}
        aria-hidden="true"
      >
        <p class="text-caption text-fg-muted">{tip.title}</p>
        <div class="mt-1.5 flex flex-col gap-1">
          {#each tip.rows as r (r.key)}
            <div class="flex items-center gap-2 text-body-sm">
              <span class="h-0.5 w-3 shrink-0 rounded-full" style="background:{r.color}"></span>
              <span class="flex-1 text-fg-muted">{r.label}</span>
              <span class="font-semibold text-fg tabular-nums">
                {percent ? `${Math.round(r.share * 100)}%` : formatValue(r.value)}
              </span>
              {#if percent}<span class="w-10 text-right text-caption font-normal text-fg-subtle tabular-nums">{formatValue(r.value)}</span>{/if}
            </div>
          {/each}
          {#if tip.total !== null}
            <div class="mt-0.5 flex items-center gap-2 border-t border-line pt-1.5 text-body-sm">
              <span class="w-3"></span>
              <span class="flex-1 text-fg-muted">Total</span>
              <span class="font-semibold text-fg tabular-nums">{formatValue(tip.total)}</span>
            </div>
          {/if}
          {#if tip.cmp}
            <div class="flex items-center gap-2 text-body-sm">
              <span class="h-0.5 w-3 shrink-0 rounded-full bg-(--color-chart-6)"></span>
              <span class="flex-1 text-fg-subtle">{tip.cmp.label}</span>
              <span class="font-medium text-fg-muted tabular-nums">{formatValue(tip.cmp.value)}</span>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  {/if}
</div>

<style>
  /* Keep direct labels legible where they cross marks. */
  .halo {
    paint-order: stroke;
    stroke: var(--color-surface);
    stroke-width: 4px;
    stroke-linejoin: round;
  }
</style>
