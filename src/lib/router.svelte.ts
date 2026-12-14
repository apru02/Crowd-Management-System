/**
 * Minimal history-API router. Routes are matched in App.svelte.
 * Static hosts need an SPA fallback (public/_redirects, vercel.json).
 */
class Router {
  path = $state(location.pathname)
  search = $state(location.search)

  query = $derived(new URLSearchParams(this.search))

  constructor() {
    window.addEventListener('popstate', () => this.#sync())
  }

  navigate(to: string, { replace = false }: { replace?: boolean } = {}) {
    if (to === location.pathname + location.search) return
    const samePage = new URL(to, location.origin).pathname === location.pathname
    history[replace ? 'replaceState' : 'pushState']({}, '', to)
    this.#sync()
    if (!samePage) window.scrollTo(0, 0)
  }

  #sync() {
    this.path = location.pathname
    this.search = location.search
  }
}

export const router = new Router()

/** Only allow same-app relative paths as post-login redirects (no open redirects). */
export function safeRedirect(target: string | null, fallback = '/overview'): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/login')) return fallback
  return target
}
