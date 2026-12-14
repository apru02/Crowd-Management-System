<script lang="ts">
  import { Moon, Sun } from '@lucide/svelte'
  import { theme } from '$lib/stores/theme.svelte'

  const isDark = $derived(theme.resolved === 'dark')
  const label = $derived(isDark ? 'Switch to light mode' : 'Switch to dark mode')
</script>

<button
  type="button"
  onclick={() => theme.toggle()}
  class="theme-transition inline-flex size-9 items-center justify-center rounded-md border border-line bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg"
  aria-label={label}
  title={label}
>
  {#if isDark}<Sun class="size-[18px]" aria-hidden="true" />{:else}<Moon class="size-[18px]" aria-hidden="true" />{/if}
</button>
