<script lang="ts">
  import { CalendarRange, ChevronDown, Check } from '@lucide/svelte'
  import Popover from '$lib/components/ui/Popover.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import { filters } from '$lib/stores/filters.svelte'
  import { RANGE_PRESETS, MAX_CUSTOM_DAYS, isoDate, parseIsoDate, DAY } from '$lib/time'

  let open = $state(false)
  let from = $state('')
  let to = $state('')
  let error = $state<string>()

  const today = $derived(isoDate(Date.now(), filters.timezone))

  // Prefill the custom inputs from the current range each time the panel opens.
  $effect(() => {
    if (!open) return
    const r = filters.range
    from = isoDate(r.fromUtc, filters.timezone)
    to = isoDate(Math.max(r.fromUtc, r.toUtc - 1), filters.timezone)
    error = undefined
  })

  function apply(close: () => void) {
    const f = parseIsoDate(from, filters.timezone)
    const t = parseIsoDate(to, filters.timezone)
    if (f === null || t === null) return (error = 'Choose a start and end date.')
    if (t < f) return (error = 'The end date must be on or after the start date.')
    if ((t - f) / DAY + 1 > MAX_CUSTOM_DAYS) return (error = `Choose a range of ${MAX_CUSTOM_DAYS} days or fewer.`)
    filters.setCustom(f, t)
    close()
  }
</script>

<Popover bind:open label="Choose a date range" width="w-72">
  {#snippet trigger({ toggle, props })}
    <button
      type="button"
      {...props}
      onclick={toggle}
      class="theme-transition inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface pr-2.5 pl-3 text-body font-medium text-fg shadow-xs hover:bg-surface-hover"
    >
      <CalendarRange class="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
      <span class="whitespace-nowrap">{filters.range.label}</span>
      <ChevronDown class="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
    </button>
  {/snippet}
  {#snippet children({ close })}
    <ul class="flex flex-col" role="listbox" aria-label="Date range presets">
      {#each RANGE_PRESETS as p (p.id)}
        {@const selected = filters.preset === p.id}
        <li role="option" aria-selected={selected}>
          <button
            type="button"
            class="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-body-sm text-fg hover:bg-surface-hover"
            onclick={() => {
              filters.setPreset(p.id)
              close()
            }}
          >
            <span class={selected ? 'font-semibold' : ''}>{p.label}</span>
            {#if selected}<Check class="size-4 text-primary-fg" strokeWidth={2.75} aria-hidden="true" />{/if}
          </button>
        </li>
      {/each}
    </ul>
    <form
      class="mt-1.5 border-t border-line px-2.5 pt-3 pb-1.5"
      onsubmit={(e) => {
        e.preventDefault()
        apply(close)
      }}
    >
      <p class="flex items-center justify-between text-caption text-fg-muted">
        Custom range
        {#if filters.preset === 'custom'}<Check class="size-4 text-primary-fg" strokeWidth={2.75} aria-hidden="true" />{/if}
      </p>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <label class="flex flex-col gap-1 text-caption font-normal text-fg-subtle">
          From
          <input type="date" bind:value={from} max={today} required class="h-8 rounded-md border border-line-strong bg-surface px-2 text-body-sm text-fg" />
        </label>
        <label class="flex flex-col gap-1 text-caption font-normal text-fg-subtle">
          To
          <input type="date" bind:value={to} max={today} required class="h-8 rounded-md border border-line-strong bg-surface px-2 text-body-sm text-fg" />
        </label>
      </div>
      {#if error}<p class="mt-2 text-caption font-normal text-danger-fg dark:text-danger" role="alert">{error}</p>{/if}
      <Button type="submit" size="sm" block class="mt-2.5">Apply range</Button>
    </form>
  {/snippet}
</Popover>
