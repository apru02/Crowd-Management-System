<!-- Small trend line for KPI tiles. Decorative: the tile's number carries the value. -->
<script lang="ts">
  import { scaleLinear } from 'd3-scale'
  import { area, curveMonotoneX, line } from 'd3-shape'

  interface Props {
    values: number[]
    color?: string
    height?: number
    /** Index to highlight with a dot (defaults to the last point). */
    mark?: number | null
  }
  let { values, color = 'var(--color-chart-1)', height = 40, mark }: Props = $props()

  const uid = $props.id()
  let width = $state(0)

  const pad = 4
  const xs = $derived(scaleLinear().domain([0, Math.max(1, values.length - 1)]).range([pad, Math.max(pad, width - pad)]))
  const ys = $derived(
    scaleLinear()
      .domain([Math.min(0, ...values), Math.max(1, ...values)])
      .range([height - 2, pad]),
  )
  const linePath = $derived(line<number>().x((_, i) => xs(i)).y((v) => ys(v)).curve(curveMonotoneX)(values) ?? '')
  const areaPath = $derived(
    area<number>().x((_, i) => xs(i)).y0(height).y1((v) => ys(v)).curve(curveMonotoneX)(values) ?? '',
  )
  const markIdx = $derived(mark === undefined ? values.length - 1 : mark)
</script>

<div bind:clientWidth={width} style="height:{height}px" aria-hidden="true">
  {#if width && values.length > 1}
    <svg {width} {height} class="block overflow-visible">
      <defs>
        <linearGradient id="sp-{uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={color} stop-opacity="0.22" />
          <stop offset="1" stop-color={color} stop-opacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#sp-{uid})" />
      <path d={linePath} fill="none" stroke={color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      {#if markIdx !== null && markIdx >= 0 && markIdx < values.length}
        <circle cx={xs(markIdx)} cy={ys(values[markIdx])} r="3.5" fill={color} stroke="var(--color-surface)" stroke-width="2" />
      {/if}
    </svg>
  {/if}
</div>
