<!--
  Logo lockups.
  - stacked: mark + "Crowd" / "MANAGEMENT SYSTEM" (sidebar, login) — default
  - inline:  mark + "Crowd Management System" on one line (wide headers)
  - mark:    mark only (collapsed sidebar, favicon-sized spots)
  Clear space around any lockup ≥ half the mark's size.
-->
<script lang="ts">
  import LogoMark from './LogoMark.svelte'

  interface Props {
    variant?: 'stacked' | 'inline' | 'mark'
    size?: 'sm' | 'md' | 'lg'
    class?: string
  }

  let { variant = 'stacked', size = 'md', class: className = '' }: Props = $props()

  const markPx = $derived({ sm: 28, md: 36, lg: 48 }[size])
</script>

{#if variant === 'mark'}
  <LogoMark size={markPx} class={className} />
{:else}
  <span
    class={[
      'inline-flex items-center select-none',
      size === 'lg' ? 'gap-3' : 'gap-2.5',
      className,
    ]}
    role="img"
    aria-label="Crowd Management System"
  >
    <LogoMark size={markPx} title="" />
    {#if variant === 'stacked'}
      <span class="flex flex-col" aria-hidden="true">
        <span
          class={[
            'font-semibold tracking-[-0.025em] text-fg',
            { sm: 'text-[0.9375rem] leading-4', md: 'text-[1.0625rem] leading-5', lg: 'text-[1.375rem] leading-6' }[size],
          ]}>Crowd</span
        >
        <span
          class={[
            'font-medium uppercase tracking-[0.09em] text-fg-subtle',
            { sm: 'text-[0.5625rem] leading-3', md: 'text-[0.625rem] leading-3.5', lg: 'text-[0.75rem] leading-4' }[size],
          ]}>Management System</span
        >
      </span>
    {:else}
      <span
        class={[
          'font-semibold tracking-[-0.02em] whitespace-nowrap text-fg',
          { sm: 'text-[0.9375rem]', md: 'text-[1.0625rem]', lg: 'text-[1.375rem]' }[size],
        ]}
        aria-hidden="true"
      >
        Crowd <span class="font-normal text-fg-muted">Management System</span>
      </span>
    {/if}
  </span>
{/if}
