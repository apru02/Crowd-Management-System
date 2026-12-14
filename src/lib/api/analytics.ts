import { request } from './client'
import type {
  DemographicsResponse,
  DwellResponse,
  EntryExitResponse,
  FootfallResponse,
  OccupancyResponse,
  RangeQuery,
  Site,
} from './types'

/*
 * The analytics service answers one query in 3–8 s and slows down sharply when
 * several arrive at once (7 parallel calls: ~23 s each). So analytics calls go
 * through a small FIFO queue: the first queries a page asks for (the current
 * period) come back first, and the timeout only starts once a call is sent.
 */
const MAX_CONCURRENT = 3
const ANALYTICS_TIMEOUT_MS = 90_000
let running = 0
const waiting: (() => void)[] = []

async function limited<T>(run: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  if (running >= MAX_CONCURRENT) {
    await new Promise<void>((resolve, reject) => {
      const go = () => {
        signal?.removeEventListener('abort', cancel)
        resolve()
      }
      const cancel = () => {
        const i = waiting.indexOf(go)
        if (i >= 0) waiting.splice(i, 1)
        reject(signal?.reason)
      }
      signal?.addEventListener('abort', cancel, { once: true })
      waiting.push(go)
    })
  }
  running++
  try {
    return await run()
  } finally {
    running--
    waiting.shift()?.()
  }
}

// All analytics endpoints are POST with epoch-millis UTC bounds.
const post = <T>(path: string, body: object, signal?: AbortSignal) =>
  limited(() => request<T>(path, { method: 'POST', body, signal, timeoutMs: ANALYTICS_TIMEOUT_MS }), signal)

export const getSites = (signal?: AbortSignal) => request<Site[]>('/api/sites', { signal })

export const getFootfall = (q: RangeQuery, signal?: AbortSignal) =>
  post<FootfallResponse>('/api/analytics/footfall', q, signal)

export const getDwell = (q: RangeQuery, signal?: AbortSignal) => post<DwellResponse>('/api/analytics/dwell', q, signal)

export const getOccupancy = (q: RangeQuery, signal?: AbortSignal) =>
  post<OccupancyResponse>('/api/analytics/occupancy', q, signal)

export const getDemographics = (q: RangeQuery, signal?: AbortSignal) =>
  post<DemographicsResponse>('/api/analytics/demographics', q, signal)

export const getEntries = (q: RangeQuery & { pageNumber: number; pageSize: number }, signal?: AbortSignal) =>
  post<EntryExitResponse>('/api/analytics/entry-exit', q, signal)

export const startSimulation = () => request<{ message: string }>('/api/sim/start')
export const stopSimulation = () => request<{ message: string }>('/api/sim/stop')
