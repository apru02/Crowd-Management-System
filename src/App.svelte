<script lang="ts">
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
</script>

<div class="flex min-h-screen flex-col">
  <header
    class="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 dark:border-slate-800 dark:bg-slate-900"
  >
    <h1 class="text-lg font-semibold">Crowd Management System</h1>
    <ThemeToggle />
  </header>

  <main class="flex flex-1 items-center justify-center p-6">
    <div
      class="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-sm text-slate-500 dark:text-slate-400">Svelte 5 · Vite · TypeScript · Tailwind</p>
      <p class="mt-2 text-2xl font-semibold text-teal-700 dark:text-teal-400">Project scaffold ready</p>
    </div>
  </main>
</div>
