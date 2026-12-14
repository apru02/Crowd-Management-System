<!-- Table twin of a chart: every value the chart encodes, readable without hover. -->
<script lang="ts">
  interface Props {
    columns: { label: string; align?: 'left' | 'right' }[]
    rows: (string | number)[][]
    height?: number
    caption: string
  }
  let { columns, rows, height = 280, caption }: Props = $props()
</script>

<div class="overflow-auto rounded-md border border-line" style="max-height:{height}px">
  <table class="w-full border-collapse text-body-sm">
    <caption class="sr-only">{caption}</caption>
    <thead class="sticky top-0 z-10 bg-surface-sunken">
      <tr>
        {#each columns as c (c.label)}
          <th scope="col" class={['border-b border-line px-3 py-2 text-caption whitespace-nowrap text-fg-muted', c.align === 'right' ? 'text-right' : 'text-left']}>
            {c.label}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as row, ri (ri)}
        <tr class="border-b border-line last:border-0 hover:bg-surface-hover">
          {#each row as cell, ci (ci)}
            <td class={['px-3 py-2 whitespace-nowrap tabular-nums', ci === 0 ? 'text-fg-muted' : 'text-fg', columns[ci]?.align === 'right' ? 'text-right' : 'text-left']}>
              {cell}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
