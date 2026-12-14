<!--
  Weekday × hour heatmap (sequential, one hue). Each cell is its own hover/focus
  target. Missing cells (no data) are drawn as empty wells, not as zero.
-->
<script lang="ts">
  interface Props {
    /** 7 rows (Mon…Sun) × 24 columns; null = no data */
    values: (number | null)[][]
    formatValue: (v: number) => string
    ariaLabel: string
    valueLabel: string
  }
  let { values, formatValue, ariaLabel, valueLabel }: Props = $props()

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const hh = (h: number) => `${String(h).padStart(2, '0')}:00`

  let hover = $state<{ d: number; h: number } | null>(null)
  let width = $state(0)

  const flat = $derived(values.flat().filter((v): v is number => v !== null))
  const max = $derived(Math.max(1, ...flat))
  /*
   * Colour domain starts at the 10th percentile, not zero: busy sites sit in a
   * narrow band (e.g. 105–121), which a 0–max scale paints as one flat colour.
   * Values below the floor share the lightest step; the legend says "≤ floor".
   */
  const floor = $derived.by(() => {
    if (!flat.length) return 0
    const sorted = [...flat].sort((a, b) => a - b)
    const p10 = sorted[Math.floor(sorted.length * 0.1)]
    return p10 < max ? p10 : 0
  })

  /** 8% → 100% of the series hue, mixed into the sunken surface. */
  const fill = (v: number | null) => {
    if (v === null) return 'transparent'
    const t = Math.min(1, Math.max(0, (v - floor) / (max - floor || 1)))
    return `color-mix(in oklab, var(--color-chart-1) ${Math.round(8 + t * 92)}%, var(--color-surface-sunken))`
  }

  const labelW = 36
  const cellW = $derived(Math.max(8, (width - labelW) / 24))
  const tip = $derived(hover ? { ...hover, v: values[hover.d]?.[hover.h] ?? null } : null)
</script>

<div class="relative" bind:clientWidth={width}>
  <div role="grid" aria-label={ariaLabel} class="flex flex-col gap-0.5">
    {#each values as row, d (d)}
      <div role="row" class="flex items-center gap-0.5">
        <span role="rowheader" class="shrink-0 text-caption font-normal text-fg-subtle" style="width:{labelW - 2}px">{DAYS[d]}</span>
        {#each row as v, h (h)}
          <div
            role="gridcell"
            tabindex={d === 0 && h === 0 ? 0 : -1}
            aria-label="{DAYS[d]} {hh(h)}: {v === null ? 'no data' : `${formatValue(v)} ${valueLabel}`}"
            class={[
              'h-6 flex-1 rounded-[3px] outline-offset-1 transition-[transform,box-shadow] duration-100',
              v === null && 'ring-1 ring-line ring-inset',
              hover?.d === d && hover?.h === h && 'z-10 scale-110 shadow-sm ring-2 ring-surface',
            ]}
            style="background:{fill(v)}"
            onpointerenter={() => (hover = { d, h })}
            onpointerleave={() => (hover = null)}
            onfocus={() => (hover = { d, h })}
            onblur={() => (hover = null)}
            onkeydown={(e) => {
              const moves: Record<string, [number, number]> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }
              const mv = moves[e.key]
              if (!mv) return
              e.preventDefault()
              const nd = Math.min(6, Math.max(0, d + mv[0]))
              const nh = Math.min(23, Math.max(0, h + mv[1]))
              const grid = (e.currentTarget as HTMLElement).closest('[role=grid]')
              ;(grid?.querySelectorAll('[role=row]')[nd]?.querySelectorAll('[role=gridcell]')[nh] as HTMLElement)?.focus()
            }}
          ></div>
        {/each}
      </div>
    {/each}
    <div class="flex" aria-hidden="true">
      <span class="shrink-0" style="width:{labelW}px"></span>
      {#each Array(24) as _, h (h)}
        <span class="flex-1 text-[11px] text-fg-subtle tabular-nums">{h % 3 === 0 ? hh(h) : ''}</span>
      {/each}
    </div>
  </div>

  <div class="mt-3 flex items-center justify-end gap-2 text-caption font-normal text-fg-subtle" aria-hidden="true">
    <span>Less</span>
    <span class="tabular-nums">{floor > 0 ? '≤ ' : ''}{formatValue(floor)}</span>
    <span class="h-2 w-28 rounded-full" style="background:linear-gradient(90deg, color-mix(in oklab, var(--color-chart-1) 8%, var(--color-surface-sunken)), var(--color-chart-1))"></span>
    <span class="tabular-nums">{formatValue(max)}</span>
    <span>More</span>
  </div>

  {#if tip}
    {@const left = labelW + (tip.h + 0.5) * cellW}
    <div
      class="pointer-events-none absolute z-20 rounded-md border border-line bg-surface-raised px-3 py-2 shadow-md"
      style="top:{tip.d * 26 - 52}px; {left > width - 180 ? `right:${width - left}px` : `left:${left}px`}"
      aria-hidden="true"
    >
      <p class="text-caption text-fg-muted">{DAYS[tip.d]} · {hh(tip.h)}–{hh((tip.h + 1) % 24)}</p>
      <p class="text-body-sm text-fg">
        {#if tip.v === null}<span class="text-fg-subtle">No data</span>{:else}<span class="font-semibold tabular-nums">{formatValue(tip.v)}</span>
          <span class="text-fg-muted">{valueLabel}</span>{/if}
      </p>
    </div>
  {/if}
</div>
