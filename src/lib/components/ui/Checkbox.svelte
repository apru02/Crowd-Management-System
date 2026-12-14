<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLInputAttributes, 'type'> {
    label: string
    checked?: boolean
  }

  let { label, checked = $bindable(false), id, class: className, ...rest }: Props = $props()
  const uid = $props.id()
  const inputId = $derived(id ?? `check-${uid}`)
</script>

<label for={inputId} class={['inline-flex cursor-pointer items-center gap-2 text-body-sm text-fg-muted select-none', className]}>
  <input
    id={inputId}
    type="checkbox"
    bind:checked
    class="size-4 shrink-0 cursor-pointer rounded-xs border-line-strong accent-(--color-primary)"
    {...rest}
  />
  {label}
</label>
