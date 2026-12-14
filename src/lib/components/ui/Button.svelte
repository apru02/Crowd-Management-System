<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { LoaderCircle } from '@lucide/svelte'

  interface Props extends HTMLButtonAttributes {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    loading?: boolean
    /** Stretch to the container's width (forms). */
    block?: boolean
    children: Snippet
  }

  let {
    variant = 'primary',
    size = 'md',
    loading = false,
    block = false,
    disabled,
    type = 'button',
    class: className,
    children,
    ...rest
  }: Props = $props()

  const variants = {
    primary: 'bg-primary text-fg-on-primary shadow-xs hover:bg-primary-hover',
    secondary: 'border border-line-strong bg-surface text-fg shadow-xs hover:bg-surface-hover',
    ghost: 'text-fg-muted hover:bg-surface-hover hover:text-fg',
    danger: 'bg-red-600 text-white shadow-xs hover:bg-red-700',
  }
  const sizes = {
    sm: 'h-8 gap-1.5 rounded-sm px-3 text-body-sm',
    md: 'h-9 gap-2 rounded-md px-4 text-body',
    lg: 'h-11 gap-2 rounded-md px-5 text-body',
  }
</script>

<button
  {type}
  disabled={disabled || loading}
  aria-busy={loading || undefined}
  class={[
    'theme-transition inline-flex items-center justify-center font-medium whitespace-nowrap select-none',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0',
    variants[variant],
    sizes[size],
    block && 'w-full',
    className,
  ]}
  {...rest}
>
  {#if loading}<LoaderCircle class="animate-spin" aria-hidden="true" />{/if}
  {@render children()}
</button>
