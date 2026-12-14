<!-- Donut for part-to-whole. Centre shows the hovered part or the total. -->
<script lang="ts">
  import { arc, pie } from 'd3-shape'
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import { untrack } from 'svelte'

  interface Part {
    key: string
    label: string
    value: number
    color: string
  }
  interface Props {
    parts: Part[]
    size?: number
    centerLabel: string
    formatValue: (v: number) => string
    ariaLabel: string
  }
  let { parts, size = 176, centerLabel, formatValue, ariaLabel }: Props = $props()

  let hover = $state<string | null>(null)
  const total = $derived(parts.reduce((s, p) => s + p.value, 0))
  const values = new Tween(untrack(() => parts.map(() => 0)), { duration: 700, easing: cubicOut })
  $effect(() => {
    values.set(parts.map((p) => p.value))
  })

  const r = $derived(size / 2)
  const slices = $derived(
    pie<number>()
      .sort(null)
      .padAngle(total ? 0.025 : 0)
      .value((v) => v)(values.current.some((v) => v > 0) ? values.current : [1]),
  )
  const arcGen = $derived(arc<{ startAngle: number; endAngle: number; padAngle: number }>().innerRadius(r * 0.7).outerRadius(r).cornerRadius(4))
  const arcHover = $derived(arc<{ startAngle: number; endAngle: number; padAngle: number }>().innerRadius(r * 0.7).outerRadius(r + 3).cornerRadius(4))

  const active = $derived(parts.find((p) => p.key === hover))
  const summary = $derived(parts.map((p) => `${p.label} ${total ? Math.round((p.value / total) * 100) : 0}%`).join(', '))
</script>

<div class="relative mx-auto" style="width:{size}px;height:{size}px" role="img" aria-label="{ariaLabel}: {summary}">
  <svg width={size} height={size} class="overflow-visible">
    <g transform="translate({r},{r})">
      {#each slices as s, i (i)}
        {@const p = parts[i]}
        <path
          d={(p && hover === p.key ? arcHover(s) : arcGen(s)) ?? ''}
          fill={total && p ? p.color : 'var(--color-surface-sunken)'}
          opacity={hover && p && hover !== p.key ? 0.45 : 1}
          class="transition-opacity duration-150"
          role="presentation"
          onpointerenter={() => p && (hover = p.key)}
          onpointerleave={() => (hover = null)}
        />
      {/each}
    </g>
  </svg>
  <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
    {#if active && total}
      <span class="text-[1.375rem] leading-7 font-semibold text-fg">{Math.round((active.value / total) * 100)}%</span>
      <span class="text-caption text-fg-muted">{active.label}</span>
    {:else}
      <span class="text-[1.375rem] leading-7 font-semibold text-fg">{formatValue(total)}</span>
      <span class="text-caption text-fg-muted">{centerLabel}</span>
    {/if}
  </div>
</div>
