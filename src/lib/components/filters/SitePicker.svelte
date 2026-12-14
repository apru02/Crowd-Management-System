<script lang="ts">
  import { MapPin, ChevronDown, Check } from '@lucide/svelte'
  import Popover from '$lib/components/ui/Popover.svelte'
  import { sites } from '$lib/stores/sites.svelte'
  import { filters } from '$lib/stores/filters.svelte'
  import { formatTzOffset } from '$lib/time'

  let open = $state(false)
</script>

<Popover bind:open label="Choose a site" width="w-80">
  {#snippet trigger({ toggle, props })}
    <button
      type="button"
      {...props}
      onclick={toggle}
      class="theme-transition inline-flex h-9 max-w-72 items-center gap-2 rounded-md border border-line-strong bg-surface pr-2.5 pl-3 text-body font-medium text-fg shadow-xs hover:bg-surface-hover"
    >
      <MapPin class="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
      <span class="truncate">{filters.site?.name ?? (sites.loading ? 'Loading sites…' : 'Select site')}</span>
      <ChevronDown class="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
    </button>
  {/snippet}
  {#snippet children({ close })}
    <ul class="flex max-h-80 flex-col overflow-y-auto" role="listbox" aria-label="Sites">
      {#each sites.list as s (s.siteId)}
        {@const selected = s.siteId === filters.siteId}
        <li role="option" aria-selected={selected}>
          <button
            type="button"
            class={['flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left hover:bg-surface-hover', selected && 'bg-surface-hover']}
            onclick={() => {
              filters.setSite(s.siteId)
              close()
            }}
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate text-body-sm font-medium text-fg">{s.name}</span>
              <span class="block truncate text-caption font-normal text-fg-subtle">{s.city}, {s.country} · {formatTzOffset(s.timezone)}</span>
            </span>
            {#if selected}<Check class="size-4 shrink-0 text-primary-fg" strokeWidth={2.5} aria-hidden="true" />{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/snippet}
</Popover>
