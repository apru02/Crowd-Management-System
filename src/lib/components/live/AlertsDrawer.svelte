<!-- Bell button + slide-over with the full live alert stream. -->
<script lang="ts">
  import { Bell, X, Inbox } from '@lucide/svelte'
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte'
  import AlertItem from './AlertItem.svelte'
  import { portal } from '$lib/actions/portal'
  import { live } from '$lib/live/live.svelte'
  import { filters } from '$lib/stores/filters.svelte'

  let level = $state<'all' | 'high' | 'medium' | 'low'>('all')
  let scope = $state<'site' | 'all'>('site')
  let panel = $state<HTMLElement>()

  const list = $derived(
    live.alerts.filter(
      (a) => (level === 'all' || a.severity === level) && (scope === 'all' || !a.siteId || a.siteId === filters.siteId),
    ),
  )

  function show() {
    live.drawerOpen = true
    live.markAllRead()
    queueMicrotask(() => panel?.focus())
  }

  $effect(() => {
    if (!live.drawerOpen) return
    live.markAllRead()
    queueMicrotask(() => panel?.focus())
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (live.drawerOpen = false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // Keep unread at zero while the drawer is open.
  $effect(() => {
    if (live.drawerOpen && live.unread) live.markAllRead()
  })
</script>

<button
  type="button"
  onclick={show}
  class="theme-transition relative inline-flex size-9 items-center justify-center rounded-md border border-line bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg"
  aria-label={live.unread ? `Alerts, ${live.unread} new` : 'Alerts'}
  title="Alerts"
>
  <Bell class="size-[18px]" aria-hidden="true" />
  {#if live.unread}
    <span class="absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white ring-2 ring-surface tabular-nums dark:text-slate-950">
      {live.unread > 99 ? '99+' : live.unread}
    </span>
  {/if}
</button>

{#if live.drawerOpen}
  <!-- Portalled: the sticky header uses backdrop-blur, which would trap a fixed overlay inside it. -->
  <div use:portal class="fixed inset-0 z-50 flex justify-end">
    <button type="button" class="fade-in absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]" aria-label="Close alerts" onclick={() => (live.drawerOpen = false)}></button>
    <div
      bind:this={panel}
      tabindex="-1"
      class="slide-in relative flex h-full w-full max-w-md flex-col border-l border-line bg-surface-raised shadow-lg outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alerts-title"
    >
      <header class="flex items-center justify-between border-b border-line px-5 py-4">
        <div>
          <h2 id="alerts-title" class="text-subheading text-fg">Live alerts</h2>
          <p class="text-caption font-normal text-fg-muted">Entry and exit events as they happen</p>
        </div>
        <button type="button" class="inline-flex size-8 items-center justify-center rounded-md text-fg-subtle hover:bg-surface-hover hover:text-fg" aria-label="Close" onclick={() => (live.drawerOpen = false)}>
          <X class="size-4" />
        </button>
      </header>
      <div class="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <SegmentedControl
          label="Severity"
          bind:value={level}
          options={[
            { value: 'all', label: 'All' },
            { value: 'high', label: 'High' },
            { value: 'medium', label: 'Medium' },
            { value: 'low', label: 'Low' },
          ]}
        />
        <SegmentedControl
          label="Sites"
          bind:value={scope}
          options={[
            { value: 'site', label: 'This site' },
            { value: 'all', label: 'All sites' },
          ]}
        />
      </div>
      <div class="flex-1 overflow-y-auto px-5">
        {#if list.length}
          <ul class="divide-y divide-line">
            {#each list as a (a.id)}
              <li><AlertItem alert={a} tz={filters.timezone} /></li>
            {/each}
          </ul>
        {:else}
          <div class="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
            <span class="flex size-10 items-center justify-center rounded-lg bg-surface-sunken text-fg-subtle"><Inbox class="size-5" /></span>
            <p class="text-body-sm font-medium text-fg">No alerts yet</p>
            <p class="max-w-64 text-caption font-normal text-fg-muted">New entry and exit alerts will appear here while the live feed is active.</p>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .slide-in {
    animation: slide-in 220ms var(--ease-enter);
  }
  .fade-in {
    animation: fade-in 200ms var(--ease-enter);
  }
  @keyframes slide-in {
    from {
      transform: translateX(24px);
      opacity: 0;
    }
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
</style>
