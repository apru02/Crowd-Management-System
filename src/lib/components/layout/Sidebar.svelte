<script lang="ts">
  import { LayoutDashboard, Footprints, LogOut, PanelLeftClose, PanelLeftOpen } from '@lucide/svelte'
  import Logo from '$lib/components/brand/Logo.svelte'
  import { auth } from '$lib/stores/auth.svelte'
  import { filters } from '$lib/stores/filters.svelte'
  import { router } from '$lib/router.svelte'
  import { initials } from '$lib/format'

  let { collapsed = $bindable(false) }: { collapsed?: boolean } = $props()

  const nav = [
    { href: '/overview', label: 'Overview', icon: LayoutDashboard },
    { href: '/entries', label: 'Crowd entries', icon: Footprints },
  ]

  function go(e: MouseEvent, href: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    router.navigate(href + filters.search)
  }

  function signOut() {
    auth.signOut('user')
    router.navigate('/login', { replace: true })
  }
</script>

<aside
  class={[
    'theme-transition sticky top-0 flex h-screen shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200',
    collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
  ]}
  aria-label="Main navigation"
>
  <div class={['flex h-header shrink-0 items-center border-b border-line', collapsed ? 'justify-center px-2' : 'px-5']}>
    <a href="/overview" onclick={(e) => go(e, '/overview')} aria-label="Crowd Management System — Overview">
      <Logo variant={collapsed ? 'mark' : 'stacked'} size="sm" />
    </a>
  </div>

  <nav class="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
    {#if !collapsed}<p class="px-3 pt-2 pb-1.5 text-overline text-fg-subtle uppercase">Analytics</p>{/if}
    {#each nav as item (item.href)}
      {@const active = router.path === item.href}
      <a
        href={item.href}
        onclick={(e) => go(e, item.href)}
        aria-current={active ? 'page' : undefined}
        title={collapsed ? item.label : undefined}
        class={[
          'theme-transition relative flex h-10 items-center gap-3 rounded-md text-body font-medium',
          collapsed ? 'justify-center' : 'px-3',
          active ? 'bg-primary-soft text-primary-fg' : 'text-fg-muted hover:bg-surface-hover hover:text-fg',
        ]}
      >
        {#if active}<span class="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-primary"></span>{/if}
        <item.icon class="size-[18px] shrink-0" aria-hidden="true" />
        {#if !collapsed}<span>{item.label}</span>{/if}
      </a>
    {/each}
  </nav>

  <div class="border-t border-line p-3">
    <div class={['flex items-center gap-2.5 rounded-md', collapsed ? 'flex-col' : 'px-2 py-1.5']}>
      <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-caption text-primary-fg" title={auth.user?.name}>
        {initials(auth.user?.name || auth.user?.email || '')}
      </span>
      {#if !collapsed}
        <div class="min-w-0 flex-1 leading-tight">
          <p class="truncate text-body-sm font-medium text-fg">{auth.user?.name}</p>
          <p class="truncate text-caption font-normal text-fg-subtle">{auth.user?.email}</p>
        </div>
      {/if}
      <button
        type="button"
        onclick={signOut}
        class="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-subtle hover:bg-surface-hover hover:text-fg"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut class="size-4" aria-hidden="true" />
      </button>
    </div>
    <button
      type="button"
      onclick={() => (collapsed = !collapsed)}
      class={['mt-1 flex h-8 w-full items-center gap-2 rounded-md text-caption text-fg-subtle hover:bg-surface-hover hover:text-fg', collapsed ? 'justify-center' : 'px-3']}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {#if collapsed}<PanelLeftOpen class="size-4" aria-hidden="true" />{:else}<PanelLeftClose class="size-4" aria-hidden="true" />Collapse{/if}
    </button>
  </div>
</aside>
