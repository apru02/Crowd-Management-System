/**
 * Minimal async query with:
 * - request de-duplication + short-lived cache (the analytics API takes 2–4 s per call)
 * - cancellation of superseded requests
 * - stale-while-revalidate: `data` keeps the previous result while a new key loads,
 *   so charts hold their frame (dimmed) instead of flashing skeletons.
 *
 * Must be created during component initialisation (it uses $effect).
 */
import { untrack } from 'svelte'
import { ApiError } from '$lib/api/client'

const TTL_MS = 5 * 60_000

interface Entry {
  at: number
  promise: Promise<unknown>
  controller: AbortController
  settled: boolean
  /** Components currently waiting on this request. */
  subscribers: number
}
const cache = new Map<string, Entry>()

/**
 * Shared, cached request. Returns the promise plus a release function: when the
 * last subscriber releases a request that is still pending (e.g. the user left
 * the page or changed filters), it is aborted so it stops holding a slot in the
 * analytics queue.
 */
function cached<T>(key: string, run: (signal: AbortSignal) => Promise<T>, force: boolean) {
  let entry = cache.get(key)
  if (force || !entry || (entry.settled && Date.now() - entry.at >= TTL_MS)) {
    const controller = new AbortController()
    const promise = run(controller.signal)
    const created: Entry = { at: Date.now(), promise, controller, settled: false, subscribers: 0 }
    promise.then(
      () => (created.settled = true),
      () => {
        created.settled = true
        if (cache.get(key) === created) cache.delete(key)
      },
    )
    cache.set(key, created)
    entry = created
  }
  const e = entry
  e.subscribers++
  let released = false
  return {
    promise: e.promise as Promise<T>,
    release() {
      if (released) return
      released = true
      e.subscribers--
      // Defer: a component re-subscribing in the same tick (prefetched page
      // becoming the current page) keeps the request alive.
      setTimeout(() => {
        if (e.subscribers <= 0 && !e.settled) {
          e.controller.abort()
          if (cache.get(key) === e) cache.delete(key)
        }
      }, 0)
    },
  }
}

export function invalidateQueries(prefix = '') {
  for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k)
}

export class Query<T> {
  data = $state<T | undefined>(undefined)
  error = $state<string | undefined>(undefined)
  /** True while any request is in flight (first load or refresh). */
  loading = $state(false)
  /** Key of the data currently held — compare with the requested key to know if it is stale. */
  dataKey = $state<string | null>(null)
  updatedAt = $state<number | null>(null)

  #key: () => string | null
  #fetcher: (signal: AbortSignal) => Promise<T>
  #reloadTick = $state(0)
  #force = false

  /** First load for this key (nothing to show yet). */
  get initialLoading() {
    return this.loading && this.data === undefined
  }
  /** Showing data for a different key while the new one loads. */
  get stale() {
    return this.loading && this.data !== undefined
  }

  constructor(key: () => string | null, fetcher: (signal: AbortSignal) => Promise<T>) {
    this.#key = key
    this.#fetcher = fetcher

    $effect(() => {
      void this.#reloadTick
      const k = this.#key()
      if (k === null) {
        this.loading = false
        return
      }
      let cancelled = false
      const force = this.#force
      this.#force = false
      this.loading = true
      this.error = undefined

      // The fetcher reads filter state; don't let those reads become effect dependencies.
      const req = cached(k, (signal) => untrack(() => this.#fetcher(signal)), force)
      req.promise.then(
        (value) => {
          if (cancelled) return
          this.data = value
          this.dataKey = k
          this.updatedAt = Date.now()
          this.loading = false
        },
        (err) => {
          if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return
          this.error = err instanceof ApiError ? err.message : 'Could not load this data.'
          this.loading = false
        },
      )
      return () => {
        cancelled = true
        req.release()
      }
    })
  }

  /** Bypass the cache and fetch again. */
  refresh() {
    this.#force = true
    this.#reloadTick++
  }
}
