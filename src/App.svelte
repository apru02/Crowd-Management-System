<script lang="ts">
  import Login from './pages/auth/Login.svelte'
  import Overview from './pages/Overview.svelte'
  import BrandGuide from './pages/BrandGuide.svelte'
  import Logo from '$lib/components/brand/Logo.svelte'
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
  import { auth } from '$lib/stores/auth.svelte'
  import { router, safeRedirect } from '$lib/router.svelte'

  type View = 'login' | 'overview' | 'design-system' | { redirect: string }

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
    if (path === '/overview') return 'overview'
    return { redirect: '/overview' }
  })

  $effect(() => {
    if (typeof view === 'object') router.navigate(view.redirect, { replace: true })
  })
</script>

{#if view === 'login'}
  <Login />
{:else if view === 'overview'}
  <Overview />
{:else if view === 'design-system'}
  <div class="flex min-h-screen flex-col">
    <header class="theme-transition sticky top-0 z-20 flex h-header items-center justify-between border-b border-line bg-surface/85 px-8 backdrop-blur">
      <Logo variant="stacked" size="sm" />
      <ThemeToggle />
    </header>
    <main class="flex-1"><BrandGuide /></main>
  </div>
{/if}
