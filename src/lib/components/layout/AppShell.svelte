<script lang="ts">
  import type { Snippet } from 'svelte'
  import Sidebar from './Sidebar.svelte'
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
  import LiveStatus from '$lib/components/live/LiveStatus.svelte'
  import AlertsDrawer from '$lib/components/live/AlertsDrawer.svelte'
  import { filters } from '$lib/stores/filters.svelte'

  interface Props {
    title: string
    children: Snippet
  }
  let { title, children }: Props = $props()

  const KEY = 'cms-sidebar-collapsed'
  let collapsed = $state(typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1')
  $effect(() => {
    try {
      localStorage.setItem(KEY, collapsed ? '1' : '0')
    } catch {
      /* ignore */
    }
  })
</script>

<div class="flex min-h-screen">
  <Sidebar bind:collapsed />
  <div class="flex min-w-0 flex-1 flex-col">
    <header class="theme-transition sticky top-0 z-30 flex h-header shrink-0 items-center justify-between gap-4 border-b border-line bg-surface/85 px-6 backdrop-blur-md lg:px-8">
      <div class="min-w-0">
        <h1 class="truncate text-heading text-fg">{title}</h1>
      </div>
      <div class="flex items-center gap-2">
        {#if filters.site}<LiveStatus />{/if}
        <AlertsDrawer />
        <ThemeToggle />
      </div>
    </header>
    <main class="mx-auto w-full max-w-content flex-1 px-6 py-6 lg:px-8">
      {@render children()}
    </main>
  </div>
</div>
