import { getSites } from '$lib/api/analytics'
import { ApiError } from '$lib/api/client'
import type { Site } from '$lib/api/types'

class SitesStore {
  list = $state<Site[]>([])
  loading = $state(false)
  error = $state<string | undefined>()
  #loaded = false

  byId(id: string | null | undefined) {
    return this.list.find((s) => s.siteId === id)
  }

  async load(force = false) {
    if ((this.#loaded && !force) || this.loading) return
    this.loading = true
    this.error = undefined
    try {
      const sites = await getSites()
      this.list = [...sites].sort((a, b) => a.name.localeCompare(b.name))
      this.#loaded = true
    } catch (err) {
      this.error = err instanceof ApiError ? err.message : 'Could not load sites.'
    } finally {
      this.loading = false
    }
  }

  reset() {
    this.list = []
    this.#loaded = false
  }
}

export const sites = new SitesStore()
