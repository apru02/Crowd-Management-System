<script lang="ts">
  import { LogIn, LogOut, Activity } from '@lucide/svelte'
  import type { LiveAlert } from '$lib/live/events'
  import { formatClock } from '$lib/time'

  let { alert, tz, compact = false }: { alert: LiveAlert; tz: string; compact?: boolean } = $props()

  const tone = {
    high: 'bg-danger-soft text-danger-fg',
    medium: 'bg-warning-soft text-warning-fg',
    low: 'bg-surface-sunken text-fg-muted',
  }
  const Icon = $derived(alert.action === 'entry' ? LogIn : alert.action === 'exit' ? LogOut : Activity)
  const verb = $derived(alert.action === 'entry' ? 'Entry' : alert.action === 'exit' ? 'Exit' : 'Movement')
</script>

<div class={['flex items-start gap-3', compact ? 'py-2.5' : 'py-3']}>
  <span class={['mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md', tone[alert.severity]]}>
    <Icon class="size-4" aria-hidden="true" />
  </span>
  <div class="min-w-0 flex-1">
    <p class="truncate text-body-sm text-fg">
      <span class="font-medium">{verb}</span>
      {#if alert.zoneName}<span class="text-fg-muted"> · {alert.zoneName}</span>{/if}
    </p>
    <p class="mt-0.5 truncate text-caption font-normal text-fg-subtle">
      {alert.personName ?? alert.siteName ?? 'Visitor'}{#if alert.personName && alert.siteName}
        · {alert.siteName}{/if}
    </p>
  </div>
  <div class="flex shrink-0 flex-col items-end gap-1">
    <time class="text-caption font-normal text-fg-subtle tabular-nums" datetime={new Date(alert.at).toISOString()}>{formatClock(alert.at, tz)}</time>
    <span
      class={[
        'rounded-full px-1.5 text-[10px] leading-4 font-semibold tracking-wide uppercase',
        alert.severity === 'high' ? 'bg-danger-soft text-danger-fg' : alert.severity === 'medium' ? 'bg-warning-soft text-warning-fg' : 'bg-surface-sunken text-fg-subtle',
      ]}>{alert.severity}</span
    >
  </div>
</div>
