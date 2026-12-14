<script lang="ts">
  interface Item {
    label: string
    color: string
    /** Mirror the mark: line for line series, rect for bars/areas, dash for reference lines. */
    kind?: 'line' | 'rect' | 'dash'
    value?: string
  }
  let { items, class: className = '' }: { items: Item[]; class?: string } = $props()
</script>

<ul class={['flex flex-wrap items-center gap-x-4 gap-y-1.5', className]}>
  {#each items as it (it.label)}
    <li class="flex items-center gap-1.5 text-caption text-fg-muted">
      {#if it.kind === 'line'}
        <span class="h-0.5 w-3.5 rounded-full" style="background:{it.color}"></span>
      {:else if it.kind === 'dash'}
        <span class="w-3.5 border-t-[1.5px] border-dashed" style="border-color:{it.color}"></span>
      {:else}
        <span class="size-2.5 rounded-xs" style="background:{it.color}"></span>
      {/if}
      {it.label}
      {#if it.value}<span class="font-semibold text-fg tabular-nums">{it.value}</span>{/if}
    </li>
  {/each}
</ul>
