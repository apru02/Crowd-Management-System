<script lang="ts">
  import Login from './pages/auth/Login.svelte'
  import Overview from './pages/Overview.svelte'
  import Entries from './pages/Entries.svelte'
  import BrandGuide from './pages/BrandGuide.svelte'
  import AppShell from '$lib/components/layout/AppShell.svelte'
  import Logo from '$lib/components/brand/Logo.svelte'
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import { auth } from '$lib/stores/auth.svelte'
  import { sites } from '$lib/stores/sites.svelte'
  import { live } from '$lib/live/live.svelte'
  import { invalidateQueries } from '$lib/data/query.svelte'
  import { router, safeRedirect } from '$lib/router.svelte'

  type View = 'login' | 'overview' | 'entries' | 'design-system' | { redirect: string }

  const PAGES: Record<string, { view: View; title: string }> = {
    '/overview': { view: 'overview', title: 'Overview' },
    '/entries': { view: 'entries', title: 'Crowd entries' },
  }

  const view: View = $derived.by(() => {
    const path = router.path
    if (path === '/login') {
      return auth.isAuthenticated ? { redirect: safeRedirect(router.query.get('next')) } : 'login'
    }
    // Style guide: available in development builds only.
    if (import.meta.env.DEV && path === '/design-system') return 'design-system'

    if (!auth.isAuthenticated) {
      const next = path === '/' ? '' : `?next=${encodeURIComponent(path + router.search)}`
      return { redirect: `/login${next}` }
    }
    return PAGES[path]?.view ?? { redirect: '/overview' }
  })

  $effect(() => {
    if (typeof view === 'object') router.navigate(view.redirect, { replace: true })
  })

  // Session-scoped resources: sites list + live socket. Torn down on sign-out.
  $effect(() => {
    if (auth.isAuthenticated) {
      sites.load()
      const token = auth.token
      if (token) live.connect(token)
    } else {
      live.disconnect()
      sites.reset()
      invalidateQueries()
    }
  })
</script>

{#if view === 'login'}
  <Login />
{:else if view === 'overview' || view === 'entries'}
  <AppShell title={PAGES[router.path]?.title ?? ''}>
    {#if sites.error && !sites.list.length}
      <div class="flex flex-col items-center gap-3 py-24 text-center">
        <p class="text-body text-fg">We couldn’t load your sites.</p>
        <p class="text-body-sm text-fg-muted">{sites.error}</p>
        <Button variant="secondary" size="sm" onclick={() => sites.load(true)}>Try again</Button>
      </div>
    {:else if !sites.list.length}
      <div class="py-24 text-center text-body-sm text-fg-muted">Loading sites…</div>
    {:else if view === 'overview'}
      <Overview />
    {:else}
      <Entries />
    {/if}
  </AppShell>
{:else if view === 'design-system'}
  <div class="flex min-h-screen flex-col">
    <header class="theme-transition sticky top-0 z-20 flex h-header items-center justify-between border-b border-line bg-surface/85 px-8 backdrop-blur">
      <Logo variant="stacked" size="sm" />
      <ThemeToggle />
    </header>
    <main class="flex-1"><BrandGuide /></main>
  </div>
{/if}
