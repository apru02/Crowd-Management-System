<script lang="ts">
  import Logo from '$lib/components/brand/Logo.svelte'
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
  import BrandGuide from './pages/BrandGuide.svelte'
</script>

<div class="flex min-h-screen flex-col">
  <header
    class="theme-transition sticky top-0 z-20 flex h-header items-center justify-between border-b border-line bg-surface/85 px-8 backdrop-blur"
  >
    <Logo variant="stacked" size="sm" />
    <ThemeToggle />
  </header>

  <main class="flex-1">
    <BrandGuide />
  </main>
</div>
