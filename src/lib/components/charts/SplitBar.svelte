<!--
  Tall segmented bar: one whole split into parts (part-to-whole at a glance).
  Share labels print inside a block only when they fit.
-->
<script lang="ts">
  interface Part {
    key: string
    label: string
    value: number
    color: string
  }
  interface Props {
    parts: Part[]
    formatValue: (v: number) => string
    ariaLabel: string
  }
  let { parts, formatValue, ariaLabel }: Props = $props()

  let width = $state(0)
  let hover = $state<string | null>(null)

  const total = $derived(parts.reduce((s, p) => s + p.value, 0))
  const shares = $derived(parts.map((p) => ({ ...p, share: total ? p.value / total : 0 })))
  const summary = $derived(shares.map((p) => `${p.label} ${Math.round(p.share * 100)}%`).join(', '))
</script>

<div class="flex flex-col gap-3">
  <div class="flex h-7 w-full gap-0.5" bind:clientWidth={width} role="img" aria-label="{ariaLabel}: {summary}">
    {#each shares as p (p.key)}
      {#if p.share > 0}
        {@const px = p.share * width}
        <div
          class="relative flex h-full items-center rounded-sm transition-[flex-grow,opacity] duration-500"
          style="flex-grow:{p.share}; flex-basis:0; background:{p.color}; opacity:{hover && hover !== p.key ? 0.5 : 1}"
          onpointerenter={() => (hover = p.key)}
          onpointerleave={() => (hover = null)}
          role="presentation"
        >
          {#if px > 52}
            <span class="pl-2.5 text-caption font-semibold text-white tabular-nums">{Math.round(p.share * 100)}%</span>
          {/if}
        </div>
      {/if}
    {/each}
    {#if !total}<div class="h-full w-full rounded-sm bg-surface-sunken"></div>{/if}
  </div>
  <ul class="flex flex-col gap-2">
    {#each shares as p (p.key)}
      <li class={['flex items-center gap-2.5 text-body-sm transition-opacity', hover && hover !== p.key && 'opacity-60']}>
        <span class="size-2.5 rounded-xs" style="background:{p.color}"></span>
        <span class="flex-1 text-fg-muted">{p.label}</span>
        <span class="text-fg-subtle tabular-nums">{formatValue(p.value)}</span>
        <span class="w-12 text-right font-semibold text-fg tabular-nums">{Math.round(p.share * 100)}%</span>
      </li>
    {/each}
  </ul>
</div>
