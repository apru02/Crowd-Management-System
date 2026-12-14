<!-- One filter row above everything it scopes. -->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { RefreshCw } from '@lucide/svelte'
  import SitePicker from './SitePicker.svelte'
  import DateRangePicker from './DateRangePicker.svelte'
  import { filters } from '$lib/stores/filters.svelte'
  import { formatTzOffset, formatClock } from '$lib/time'

  interface Props {
    loading?: boolean
    updatedAt?: number | null
    onrefresh?: () => void
    extra?: Snippet
  }
  let { loading = false, updatedAt = null, onrefresh, extra }: Props = $props()

  const city = $derived(filters.site?.city)

  // After a few seconds of loading, say so: the analytics service can be slow under load.
  let slow = $state(false)
  $effect(() => {
    if (!loading) {
      slow = false
      return
    }
    const t = setTimeout(() => (slow = true), 8000)
    return () => clearTimeout(t)
  })
</script>

<div class="flex flex-wrap items-center gap-2.5">
  <SitePicker />
  <DateRangePicker />
  {@render extra?.()}

  <div class="ml-auto flex items-center gap-3">
    {#if filters.site}
      <span class="hidden text-caption font-normal text-fg-subtle xl:inline">
        Times in {city} ({formatTzOffset(filters.timezone)})
      </span>
    {/if}
    {#if onrefresh}
      <button
        type="button"
        onclick={onrefresh}
        disabled={loading}
        class="theme-transition inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-body-sm text-fg-muted hover:bg-surface-hover hover:text-fg disabled:opacity-70"
        aria-label="Refresh data"
      >
        <RefreshCw class={['size-4', loading && 'animate-spin']} aria-hidden="true" />
        <span class="hidden tabular-nums sm:inline">
          {loading ? 'Updating…' : updatedAt ? `Updated ${formatClock(updatedAt, filters.timezone).slice(0, 5)}` : 'Refresh'}
        </span>
      </button>
    {/if}
  </div>
</div>

{#if slow}
  <p class="-mt-3 flex items-center gap-2 text-caption font-normal text-fg-muted" role="status">
    <span class="size-1.5 animate-pulse rounded-full bg-warning"></span>
    The analytics service is responding slowly. Results will appear as each query completes.
  </p>
{/if}
