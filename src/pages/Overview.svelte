<!-- Placeholder: the dashboard is the next milestone. Exists so the auth flow has a protected landing page. -->
<script lang="ts">
  import { LogOut, LayoutDashboard } from '@lucide/svelte'
  import Logo from '$lib/components/brand/Logo.svelte'
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import Card from '$lib/components/ui/Card.svelte'
  import { auth } from '$lib/stores/auth.svelte'
  import { router } from '$lib/router.svelte'

  function signOut() {
    auth.signOut('user')
    router.navigate('/login', { replace: true })
  }

  const initials = $derived(
    (auth.user?.name || auth.user?.email || '?')
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join(''),
  )
</script>

<svelte:head><title>Overview · Crowd Management System</title></svelte:head>

<div class="flex min-h-screen flex-col">
  <header class="theme-transition sticky top-0 z-20 flex h-header items-center justify-between border-b border-line bg-surface px-8">
    <Logo variant="stacked" size="sm" />
    <div class="flex items-center gap-3">
      <ThemeToggle />
      <div class="flex items-center gap-2.5 border-l border-line pl-3">
        <span class="flex size-8 items-center justify-center rounded-full bg-primary-soft text-caption text-primary-fg">{initials}</span>
        <div class="hidden leading-tight sm:block">
          <p class="text-body-sm font-medium text-fg">{auth.user?.name}</p>
          <p class="text-caption font-normal text-fg-subtle capitalize">{auth.user?.role}</p>
        </div>
      </div>
      <Button variant="ghost" size="sm" onclick={signOut}><LogOut />Sign out</Button>
    </div>
  </header>

  <main class="mx-auto w-full max-w-content flex-1 px-8 py-8">
    <h1 class="text-title text-fg">Overview</h1>
    <p class="mt-1 text-body text-fg-muted">Signed in as {auth.user?.email}</p>

    <Card class="mt-8">
      <div class="flex flex-col items-center gap-3 py-16 text-center">
        <span class="flex size-11 items-center justify-center rounded-lg bg-primary-soft text-primary-fg"><LayoutDashboard class="size-5" /></span>
        <p class="text-subheading text-fg">Dashboard coming next</p>
        <p class="max-w-sm text-body-sm text-fg-muted">Live occupancy, footfall, dwell time and demographics will appear here.</p>
      </div>
    </Card>
  </main>
</div>
