<!--
  App sidebar, expanded (248px) or collapsed (72px).

  Motion: only the width animates. The logo mark, nav icons and avatar keep the
  same x-position in both states (their centres sit on the 36px axis of the
  collapsed rail), so nothing slides; labels fade out before the rail closes and
  fade in once it has opened.

  Toggle: expanded → a panel button appears at the right of the logo on hover or
  keyboard focus. Collapsed → hovering the logo mark swaps it for the expand icon.
  Shortcut: Ctrl/⌘ + B.
-->
<script lang="ts">
  import { LayoutDashboard, Footprints, LogOut, PanelLeftClose, PanelLeftOpen } from '@lucide/svelte'
  import LogoMark from '$lib/components/brand/LogoMark.svelte'
  import { auth } from '$lib/stores/auth.svelte'
  import { filters } from '$lib/stores/filters.svelte'
  import { router } from '$lib/router.svelte'
  import { initials } from '$lib/format'
  import { fade } from 'svelte/transition'

  let { collapsed = $bindable(false) }: { collapsed?: boolean } = $props()

  const nav = [
    { href: '/overview', label: 'Overview', icon: LayoutDashboard },
    { href: '/entries', label: 'Crowd entries', icon: Footprints },
  ]

  let accountOpen = $state(false)
  let accountRoot = $state<HTMLElement>()

  function go(e: MouseEvent, href: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    router.navigate(href + filters.search)
  }

  function signOut() {
    auth.signOut('user')
    router.navigate('/login', { replace: true })
  }

  function toggle() {
    collapsed = !collapsed
    accountOpen = false
  }

  // Ctrl/⌘ + B toggles the sidebar (ignored while typing in a field).
  $effect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b' || e.altKey || e.shiftKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault()
      toggle()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // Close the collapsed account menu on outside click / Escape.
  $effect(() => {
    if (!accountOpen) return
    const onDown = (e: PointerEvent) => {
      if (!accountRoot?.contains(e.target as Node)) accountOpen = false
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (accountOpen = false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  })

  /** Labels: fade out fast when closing, fade in after the rail has opened. */
  const label = $derived(
    collapsed
      ? 'pointer-events-none opacity-0 transition-opacity duration-100'
      : 'opacity-100 transition-opacity duration-200 delay-150',
  )
  const shortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘B' : 'Ctrl+B'
</script>

<aside
  class={[
    'group/sidebar theme-transition sticky top-0 z-40 flex h-screen shrink-0 flex-col border-r border-line bg-surface',
    'transition-[width] duration-300 ease-(--ease-standard) motion-reduce:transition-none',
    collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
  ]}
  aria-label="Main navigation"
>
  <!-- Brand row: mark is pinned at x=20 in both states -->
  <div class="relative flex h-header shrink-0 items-center border-b border-line">
    {#if collapsed}
      <button
        type="button"
        onclick={toggle}
        class="group/logo relative ml-5 size-8 shrink-0 rounded-md outline-offset-2"
        aria-label="Expand sidebar ({shortcut})"
        title="Expand sidebar ({shortcut})"
      >
        <span class="absolute inset-0 transition-opacity duration-150 group-hover/logo:opacity-0 group-focus-visible/logo:opacity-0">
          <LogoMark size={32} title="" />
        </span>
        <span
          class="absolute inset-0 flex items-center justify-center rounded-md bg-surface-hover text-fg opacity-0 transition-opacity duration-150 group-hover/logo:opacity-100 group-focus-visible/logo:opacity-100"
          aria-hidden="true"
        >
          <PanelLeftOpen class="size-[18px]" />
        </span>
      </button>
    {:else}
      <a
        href="/overview"
        onclick={(e) => go(e, '/overview')}
        class="ml-5 flex min-w-0 items-center gap-2.5 rounded-md outline-offset-2"
        aria-label="Crowd Management System — Overview"
      >
        <span class="shrink-0"><LogoMark size={32} title="" /></span>
        <span class={['flex flex-col whitespace-nowrap select-none', label]} aria-hidden="true">
          <span class="text-[0.9375rem] leading-4 font-semibold tracking-[-0.025em] text-fg">Crowd</span>
          <span class="text-[0.5625rem] leading-3 font-medium tracking-[0.09em] text-fg-subtle uppercase">Management System</span>
        </span>
      </a>
    {/if}

    {#if !collapsed}
      <button
        in:fade={{ delay: 180, duration: 150 }}
        type="button"
        onclick={toggle}
        class={[
          'absolute top-1/2 right-3 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-fg-subtle',
          'hover:bg-surface-hover hover:text-fg focus-visible:opacity-100',
          'opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100',
        ]}
        aria-label="Collapse sidebar ({shortcut})"
        title="Collapse sidebar ({shortcut})"
      >
        <PanelLeftClose class="size-[18px]" aria-hidden="true" />
      </button>
    {/if}
  </div>

  <!-- Nav: icons centred on x=36 in both states (12px gutter + 15px inset + 9px) -->
  <nav class="flex flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-3 py-3">
    <p class={['h-7 px-3 pt-2 text-overline whitespace-nowrap text-fg-subtle uppercase', label]} aria-hidden={collapsed}>Analytics</p>
    {#each nav as item (item.href)}
      {@const active = router.path === item.href}
      <a
        href={item.href}
        onclick={(e) => go(e, item.href)}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
        class={[
          'theme-transition relative flex h-10 items-center gap-3 overflow-hidden rounded-md pl-[15px] text-body font-medium',
          active ? 'bg-primary-soft text-primary-fg' : 'text-fg-muted hover:bg-surface-hover hover:text-fg',
        ]}
      >
        {#if active}<span class="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-primary"></span>{/if}
        <item.icon class="size-[18px] shrink-0" aria-hidden="true" />
        <span class={['whitespace-nowrap', label]}>{item.label}</span>
      </a>
    {/each}
  </nav>

  <!-- Account: avatar centred on x=36 in both states -->
  <div class="relative border-t border-line p-3" bind:this={accountRoot}>
    <div class="flex h-12 items-center gap-2.5 overflow-hidden px-2">
      {#if collapsed}
        <button
          type="button"
          onclick={() => (accountOpen = !accountOpen)}
          class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-caption text-primary-fg outline-offset-2 hover:ring-2 hover:ring-line-strong"
          aria-label="Account menu"
          aria-expanded={accountOpen}
          aria-haspopup="menu"
          title={auth.user?.name}
        >
          {initials(auth.user?.name || auth.user?.email || '')}
        </button>
      {:else}
        <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-caption text-primary-fg" aria-hidden="true">
          {initials(auth.user?.name || auth.user?.email || '')}
        </span>
      {/if}
      <div class={['min-w-0 flex-1 leading-tight', label]}>
        <p class="truncate text-body-sm font-medium text-fg">{auth.user?.name}</p>
        <p class="truncate text-caption font-normal text-fg-subtle">{auth.user?.email}</p>
      </div>
      <button
        type="button"
        onclick={signOut}
        tabindex={collapsed ? -1 : 0}
        class={['inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-subtle hover:bg-surface-hover hover:text-fg', label]}
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut class="size-4" aria-hidden="true" />
      </button>
    </div>

    {#if collapsed && accountOpen}
      <div
        class="pop-in absolute bottom-3 left-full z-50 ml-2 w-60 rounded-lg border border-line bg-surface-raised p-1.5 shadow-lg"
        role="menu"
        aria-label="Account"
      >
        <div class="px-2.5 py-2">
          <p class="truncate text-body-sm font-medium text-fg">{auth.user?.name}</p>
          <p class="truncate text-caption font-normal text-fg-subtle">{auth.user?.email}</p>
        </div>
        <div class="my-1 border-t border-line"></div>
        <button
          type="button"
          role="menuitem"
          onclick={signOut}
          class="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-body-sm text-fg hover:bg-surface-hover"
        >
          <LogOut class="size-4 text-fg-subtle" aria-hidden="true" />Sign out
        </button>
      </div>
    {/if}
  </div>
</aside>

<style>
  .pop-in {
    animation: pop-in 160ms var(--ease-enter);
    transform-origin: left bottom;
  }
  @keyframes pop-in {
    from {
      opacity: 0;
      transform: translateX(-4px) scale(0.98);
    }
  }
</style>
