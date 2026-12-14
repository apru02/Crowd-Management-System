<!--
  Compact single-choice toggle (chart views, granularity).
  Keyboard: arrow keys move the selection (radio-group pattern).
-->
<script lang="ts" generics="T extends string">
  import type { Component } from 'svelte'

  interface Option {
    value: T
    label: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    icon?: Component<any>
    disabled?: boolean
  }

  interface Props {
    options: Option[]
    value: T
    label: string
    /** Show icons only (labels become tooltips + accessible names). */
    iconOnly?: boolean
    onchange?: (value: T) => void
    class?: string
  }

  let { options, value = $bindable(), label, iconOnly = false, onchange, class: className }: Props = $props()

  let buttons: HTMLButtonElement[] = $state([])

  function select(v: T) {
    if (v === value) return
    value = v
    onchange?.(v)
  }

  function onkeydown(e: KeyboardEvent, i: number) {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    for (let step = 1; step <= options.length; step++) {
      const j = (i + dir * step + options.length) % options.length
      if (!options[j].disabled) {
        select(options[j].value)
        buttons[j]?.focus()
        break
      }
    }
  }
</script>

<div role="radiogroup" aria-label={label} class={['inline-flex rounded-md bg-surface-sunken p-0.5 ring-1 ring-line ring-inset', className]}>
  {#each options as opt, i (opt.value)}
    {@const active = opt.value === value}
    <button
      bind:this={buttons[i]}
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={iconOnly ? opt.label : undefined}
      title={iconOnly ? opt.label : undefined}
      tabindex={active ? 0 : -1}
      disabled={opt.disabled}
      onclick={() => select(opt.value)}
      onkeydown={(e) => onkeydown(e, i)}
      class={[
        'theme-transition inline-flex h-7 items-center justify-center gap-1.5 rounded-sm text-caption whitespace-nowrap',
        iconOnly ? 'w-7' : 'px-2.5',
        active ? 'bg-surface-raised text-fg shadow-xs ring-1 ring-line' : 'text-fg-muted hover:text-fg',
        'disabled:cursor-not-allowed disabled:opacity-40',
      ]}
    >
      {#if opt.icon}<opt.icon class="size-3.5 shrink-0" aria-hidden="true" />{/if}
      {#if !iconOnly}{opt.label}{/if}
    </button>
  {/each}
</div>
