<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends HTMLAttributes<HTMLElement> {
    title?: string
    description?: string
    /** Right side of the header: filters, menu, etc. */
    actions?: Snippet
    /** Remove body padding (tables, full-bleed charts). */
    flush?: boolean
    children: Snippet
  }

  let { title, description, actions, flush = false, class: className, children, ...rest }: Props = $props()
</script>

<section
  class={['theme-transition rounded-lg border border-line bg-surface shadow-xs', className]}
  {...rest}
>
  {#if title || actions}
    <header class="flex items-start justify-between gap-4 px-5 pt-5 {flush ? 'pb-4' : ''}">
      <div class="min-w-0">
        {#if title}<h3 class="text-subheading text-fg">{title}</h3>{/if}
        {#if description}<p class="mt-0.5 text-body-sm text-fg-muted">{description}</p>{/if}
      </div>
      {#if actions}<div class="flex shrink-0 items-center gap-2">{@render actions()}</div>{/if}
    </header>
  {/if}
  <div class={flush ? '' : title || actions ? 'px-5 pt-4 pb-5' : 'p-5'}>
    {@render children()}
  </div>
</section>
