/**
 * Global filter state (site + date range), kept in the URL so views are
 * shareable and survive reloads. Every chart, KPI and table reads from here.
 */
import { router } from '$lib/router.svelte'
import { sites } from '$lib/stores/sites.svelte'
import { isoDate, parseIsoDate, resolveRange, type RangePreset, type ResolvedRange } from '$lib/time'

const LAST_SITE_KEY = 'cms-last-site'
const PRESETS: RangePreset[] = ['today', 'yesterday', '7d', '30d', 'custom']

class FiltersStore {
  /** Bumped on refresh so "today" picks up the latest minute. */
  #now = $state(Date.now())

  siteId = $derived.by(() => {
    const fromUrl = router.query.get('site')
    if (fromUrl && sites.byId(fromUrl)) return fromUrl
    const last = safeGet(LAST_SITE_KEY)
    if (last && sites.byId(last)) return last
    return sites.list[0]?.siteId ?? null
  })

  site = $derived(sites.byId(this.siteId) ?? null)
  timezone = $derived(this.site?.timezone ?? 'UTC')

  preset = $derived.by<RangePreset>(() => {
    const p = router.query.get('range') as RangePreset | null
    return p && PRESETS.includes(p) ? p : 'today'
  })

  range = $derived.by<ResolvedRange>(() => {
    const tz = this.timezone
    const custom =
      this.preset === 'custom'
        ? {
            from: parseIsoDate(router.query.get('from'), tz) ?? this.#now,
            to: parseIsoDate(router.query.get('to'), tz) ?? this.#now,
          }
        : null
    // Round "now" down to the minute so repeated renders share cache keys.
    return resolveRange(this.preset, tz, custom, Math.floor(this.#now / 60_000) * 60_000)
  })

  /** Stable cache key for anything scoped by these filters. */
  key = $derived(this.siteId ? `${this.siteId}|${this.range.fromUtc}|${this.range.toUtc}` : null)

  setSite(siteId: string) {
    safeSet(LAST_SITE_KEY, siteId)
    this.#write({ site: siteId })
  }

  setPreset(preset: Exclude<RangePreset, 'custom'>) {
    this.#write({ range: preset, from: null, to: null })
  }

  setCustom(from: number, to: number) {
    const tz = this.timezone
    this.#write({ range: 'custom', from: isoDate(from, tz), to: isoDate(to, tz) })
  }

  /** Re-anchor "now" (for live ranges) — callers also force-refresh their queries. */
  touch() {
    this.#now = Date.now()
  }

  /** Query string to carry the current filters to another page. */
  get search() {
    const q = new URLSearchParams()
    for (const k of ['site', 'range', 'from', 'to']) {
      const v = router.query.get(k)
      if (v) q.set(k, v)
    }
    const s = q.toString()
    return s ? `?${s}` : ''
  }

  #write(changes: Record<string, string | null>) {
    const q = new URLSearchParams(router.search)
    if (!q.get('site') && this.siteId) q.set('site', this.siteId)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) q.delete(k)
      else q.set(k, v)
    }
    q.delete('page') // a new slice starts at page 1
    router.navigate(`${router.path}?${q}`, { replace: true })
  }
}

function safeGet(k: string) {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
function safeSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
}

export const filters = new FiltersStore()
