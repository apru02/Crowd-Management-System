<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLInputAttributes, 'size'> {
    label: string
    value?: string
    /** The underlying <input>, for focus management. */
    ref?: HTMLInputElement | null
    size?: 'md' | 'lg'
    /** Shown under the field; also marks the field invalid. */
    error?: string
    hint?: string
    /** Icon or button placed inside the field on the right (e.g. show password). */
    trailing?: Snippet
  }

  let {
    label,
    value = $bindable(''),
    ref = $bindable(null),
    size = 'md',
    error,
    hint,
    trailing,
    id,
    class: className,
    ...rest
  }: Props = $props()

  const uid = $props.id()
  const inputId = $derived(id ?? `field-${uid}`)
  const describedBy = $derived(error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined)
</script>

<div class={['flex flex-col gap-1.5', className]}>
  <label for={inputId} class="text-body-sm font-medium text-fg">{label}</label>
  <div class="relative">
    <input
      id={inputId}
      bind:this={ref}
      bind:value
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      class={[
        'theme-transition w-full rounded-md border bg-surface text-fg shadow-xs placeholder:text-fg-subtle',
        'focus:outline-none focus-visible:outline-none focus:ring-3',
        'disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-fg-subtle',
        error
          ? 'border-danger focus:ring-danger/20'
          : 'border-line-strong hover:border-fg-subtle focus:border-primary focus:ring-ring/25',
        size === 'lg' ? 'h-11 px-3.5 text-body' : 'h-9 px-3 text-body',
        trailing && 'pr-11',
      ]}
      {...rest}
    />
    {#if trailing}
      <div class="absolute inset-y-0 right-0 flex items-center pr-1.5">{@render trailing()}</div>
    {/if}
  </div>
  {#if error}
    <p id="{inputId}-error" class="text-caption text-danger-fg dark:text-danger" role="alert">{error}</p>
  {:else if hint}
    <p id="{inputId}-hint" class="text-caption font-normal text-fg-subtle">{hint}</p>
  {/if}
</div>
