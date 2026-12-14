<script lang="ts">
  import type { Snippet } from 'svelte'
  import { CircleAlert, CircleCheck, Info, TriangleAlert } from '@lucide/svelte'

  interface Props {
    tone?: 'info' | 'success' | 'warning' | 'danger'
    title?: string
    class?: string
    children?: Snippet
  }

  let { tone = 'info', title, class: className, children }: Props = $props()

  const icons = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleAlert }
  const tones = {
    info: 'bg-info-soft text-info-fg border-info/25',
    success: 'bg-success-soft text-success-fg border-success/25',
    warning: 'bg-warning-soft text-warning-fg border-warning/30',
    danger: 'bg-danger-soft text-danger-fg border-danger/25',
  }
  const Icon = $derived(icons[tone])
</script>

<div
  class={['flex gap-2.5 rounded-md border px-3.5 py-3 text-body-sm', tones[tone], className]}
  role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
>
  <Icon class="mt-px size-4 shrink-0" aria-hidden="true" />
  <div class="min-w-0">
    {#if title}<p class="font-medium">{title}</p>{/if}
    {#if children}<div class={title ? 'mt-0.5 opacity-90' : ''}>{@render children()}</div>{/if}
  </div>
</div>
