<!--
  Anchored popover: trigger + panel. Closes on outside click and Escape,
  returns focus to the trigger.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    open?: boolean
    align?: 'start' | 'end'
    /** Panel width class, e.g. w-72 */
    width?: string
    label: string
    trigger: Snippet<[{ open: boolean; toggle: () => void; props: Record<string, unknown> }]>
    children: Snippet<[{ close: () => void }]>
  }

  let { open = $bindable(false), align = 'start', width = 'w-72', label, trigger, children }: Props = $props()

  let root: HTMLDivElement
  const uid = $props.id()

  function close() {
    if (!open) return
    open = false
    ;(root?.querySelector('[data-popover-trigger]') as HTMLElement | null)?.focus()
  }
  const toggle = () => (open ? close() : (open = true))

  $effect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.contains(e.target as Node)) open = false
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  })
</script>

<div class="relative" bind:this={root}>
  {@render trigger({
    open,
    toggle,
    props: { 'data-popover-trigger': '', 'aria-expanded': open, 'aria-controls': `pop-${uid}`, 'aria-haspopup': 'dialog' },
  })}
  {#if open}
    <div
      id="pop-{uid}"
      role="dialog"
      aria-label={label}
      class={[
        'pop-in absolute top-full z-40 mt-2 rounded-lg border border-line bg-surface-raised p-1.5 shadow-lg',
        align === 'end' ? 'right-0' : 'left-0',
        width,
      ]}
    >
      {@render children({ close })}
    </div>
  {/if}
</div>

<style>
  .pop-in {
    animation: pop-in 140ms var(--ease-enter);
    transform-origin: top;
  }
  @keyframes pop-in {
    from {
      opacity: 0;
      transform: translateY(-4px) scale(0.98);
    }
  }
</style>
