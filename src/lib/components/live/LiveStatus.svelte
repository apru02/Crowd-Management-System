<!-- Connection pill + popover with feed status and simulator controls. -->
<script lang="ts">
  import { CirclePlay, CircleStop, WifiOff, Radio } from '@lucide/svelte'
  import Popover from '$lib/components/ui/Popover.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import { live } from '$lib/live/live.svelte'

  const status = $derived(
    live.isStreaming ? 'live' : live.connection === 'connected' ? 'quiet' : live.connection === 'connecting' ? 'connecting' : 'offline',
  )
  const label = $derived({ live: 'Live', quiet: 'Connected', connecting: 'Connecting…', offline: 'Offline' }[status])
  const dot = $derived({ live: 'bg-success text-success animate-live', quiet: 'bg-fg-subtle', connecting: 'bg-warning', offline: 'bg-danger' }[status])
  let open = $state(false)
</script>

<Popover bind:open align="end" width="w-80" label="Live data status">
  {#snippet trigger({ toggle, props })}
    <button
      type="button"
      {...props}
      onclick={toggle}
      class="theme-transition inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 text-body-sm font-medium text-fg hover:bg-surface-hover"
    >
      <span class={['size-2 rounded-full', dot]}></span>
      {label}
    </button>
  {/snippet}
  {#snippet children()}
    <div class="p-2.5">
      <div class="flex items-start gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-fg">
          {#if status === 'offline'}<WifiOff class="size-4" />{:else}<Radio class="size-4" />{/if}
        </span>
        <div>
          <p class="text-body-sm font-medium text-fg">
            {status === 'live' ? 'Receiving live updates' : status === 'quiet' ? 'Connected, no live events' : status === 'connecting' ? 'Connecting to live feed' : 'Live feed unavailable'}
          </p>
          <p class="mt-0.5 text-caption font-normal text-fg-muted">
            {#if status === 'quiet'}
              The data source isn’t sending events right now. Historical analytics are unaffected.
            {:else if status === 'offline'}
              Retrying automatically. Historical analytics are unaffected.
            {:else}
              Occupancy and entry/exit alerts update in real time.
            {/if}
          </p>
        </div>
      </div>

      <div class="mt-3 border-t border-line pt-3">
        <p class="text-overline text-fg-subtle uppercase">Simulator</p>
        <p class="mt-1 text-caption font-normal text-fg-muted">Generates synthetic visitor movement on the staging data source.</p>
        {#if live.simulator.forbidden}
          <p class="mt-2.5 rounded-md bg-surface-sunken px-3 py-2 text-caption font-normal text-fg-muted" role="status">
            Starting or stopping the simulator needs an administrator account. You’re signed in with a standard account, so the
            server declined the request (403).
          </p>
        {:else}
          <div class="mt-2.5 flex gap-2">
            <Button size="sm" variant="secondary" loading={live.simulator.busy} onclick={() => live.setSimulator(true)}>
              <CirclePlay />Start
            </Button>
            <Button size="sm" variant="ghost" disabled={live.simulator.busy} onclick={() => live.setSimulator(false)}>
              <CircleStop />Stop
            </Button>
          </div>
          {#if live.simulator.message}
            <p class={['mt-2 text-caption font-normal', live.simulator.tone === 'danger' ? 'text-danger-fg dark:text-danger' : 'text-fg-muted']} role="status">
              {live.simulator.message}
            </p>
          {/if}
        {/if}
      </div>
    </div>
  {/snippet}
</Popover>
