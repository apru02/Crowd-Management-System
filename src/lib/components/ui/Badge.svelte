<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'
    /** Leading status dot. `live` adds a pulse (use only for real-time data). */
    dot?: boolean | 'live'
    class?: string
    children: Snippet
  }

  let { tone = 'neutral', dot = false, class: className, children }: Props = $props()

  const tones = {
    neutral: 'bg-surface-sunken text-fg-muted ring-line',
    brand: 'bg-primary-soft text-primary-fg ring-primary/20',
    success: 'bg-success-soft text-success-fg ring-success/20',
    warning: 'bg-warning-soft text-warning-fg ring-warning/25',
    danger: 'bg-danger-soft text-danger-fg ring-danger/20',
    info: 'bg-info-soft text-info-fg ring-info/20',
  }
  const dots = {
    neutral: 'bg-fg-subtle text-fg-subtle',
    brand: 'bg-primary text-primary',
    success: 'bg-success text-success',
    warning: 'bg-warning text-warning',
    danger: 'bg-danger text-danger',
    info: 'bg-info text-info',
  }
</script>

<span
  class={[
    'inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-caption whitespace-nowrap ring-1 ring-inset',
    tones[tone],
    className,
  ]}
>
  {#if dot}
    <span class={['size-1.5 rounded-full', dots[tone], dot === 'live' && 'animate-live']} aria-hidden="true"></span>
  {/if}
  {@render children()}
</span>
