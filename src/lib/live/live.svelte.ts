/**
 * Live connection (Socket.IO): alerts feed + live occupancy per site.
 * Events are buffered and flushed a few times a second so a busy simulator
 * (≈1000 moving people) doesn't re-render the UI on every message.
 */
import { io, type Socket } from 'socket.io-client'
import { API_BASE_URL, ApiError } from '$lib/api/client'
import { startSimulation, stopSimulation } from '$lib/api/analytics'
import { ALERT_EVENT, OCCUPANCY_EVENT, toAlert, toOccupancy, type LiveAlert, type OccupancyUpdate } from './events'

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'offline'

const MAX_ALERTS = 200
const MAX_POINTS = 90
const FLUSH_MS = 400
/** No events for this long → we call the feed "quiet" rather than "live". */
const QUIET_AFTER_MS = 30_000

interface SiteLive {
  count: number
  at: number
  zones: Record<string, { count: number; name?: string }>
  history: { at: number; count: number }[]
}

class LiveStore {
  connection = $state<ConnectionState>('idle')
  lastEventAt = $state<number | null>(null)
  alerts = $state<LiveAlert[]>([])
  unread = $state(0)
  /** Alerts slide-over (shared by the header bell and the dashboard feed). */
  drawerOpen = $state(false)
  sites = $state<Record<string, SiteLive>>({})
  #now = $state(Date.now())

  /** Receiving events right now. */
  isStreaming = $derived(
    this.connection === 'connected' && this.lastEventAt !== null && this.#now - this.lastEventAt < QUIET_AFTER_MS,
  )

  simulator = $state<{ busy: boolean; message?: string; tone?: 'info' | 'danger'; forbidden: boolean }>({
    busy: false,
    forbidden: false,
  })

  #socket: Socket | null = null
  #pendingAlerts: LiveAlert[] = []
  #pendingOcc: OccupancyUpdate[] = []
  /** Occupancy events carry zone ids only; alerts carry the names. */
  #zoneNames = new Map<string, string>()
  #flushTimer: ReturnType<typeof setTimeout> | undefined
  #clock: ReturnType<typeof setInterval> | undefined

  connect(token: string) {
    if (this.#socket) return
    this.connection = 'connecting'
    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 15_000,
    })
    this.#socket = socket

    socket.on('connect', () => (this.connection = 'connected'))
    socket.on('disconnect', () => (this.connection = 'offline'))
    socket.on('connect_error', () => (this.connection = 'offline'))
    socket.onAny((event: string, payload: unknown) => this.#receive(event, payload))

    this.#clock = setInterval(() => (this.#now = Date.now()), 5_000)
  }

  disconnect() {
    this.#socket?.removeAllListeners()
    this.#socket?.disconnect()
    this.#socket = null
    clearInterval(this.#clock)
    clearTimeout(this.#flushTimer)
    this.#flushTimer = undefined
    this.#pendingAlerts = []
    this.#pendingOcc = []
    this.connection = 'idle'
    this.lastEventAt = null
    this.alerts = []
    this.unread = 0
    this.sites = {}
    this.simulator = { busy: false, forbidden: false }
  }

  markAllRead() {
    this.unread = 0
  }

  /** Live occupancy for a site, if any has arrived. */
  forSite(siteId: string | null | undefined): SiteLive | undefined {
    return siteId ? this.sites[siteId] : undefined
  }

  async setSimulator(run: boolean) {
    if (this.simulator.busy) return
    this.simulator = { ...this.simulator, busy: true, message: undefined }
    try {
      await (run ? startSimulation() : stopSimulation())
      this.simulator = {
        busy: false,
        forbidden: false,
        tone: 'info',
        message: run ? 'Simulator started. Live events will appear shortly.' : 'Simulator stopped.',
      }
    } catch (err) {
      const e = err instanceof ApiError ? err : null
      if (e?.status === 409) {
        this.simulator = { busy: false, forbidden: false, tone: 'info', message: run ? 'The simulator is already running.' : 'The simulator is not running.' }
      } else if (e?.kind === 'forbidden') {
        this.simulator = { busy: false, forbidden: true, tone: 'danger', message: 'Your account isn’t allowed to control the simulator.' }
      } else {
        this.simulator = { busy: false, forbidden: false, tone: 'danger', message: e?.message ?? 'Could not reach the simulator.' }
      }
    }
  }

  #receive(event: string, payload: unknown) {
    if (ALERT_EVENT.test(event)) {
      const a = toAlert(payload)
      if (a) this.#pendingAlerts.push(a)
    } else if (OCCUPANCY_EVENT.test(event)) {
      this.#pendingOcc.push(...toOccupancy(payload))
    } else {
      return
    }
    this.#flushTimer ??= setTimeout(() => this.#flush(), FLUSH_MS)
  }

  #flush() {
    this.#flushTimer = undefined
    const now = Date.now()

    if (this.#pendingAlerts.length) {
      const incoming = this.#pendingAlerts.sort((a, b) => b.at - a.at)
      for (const a of incoming) {
        if (!a.zoneId || !a.zoneName) continue
        // "Dubai Mall HIGH Zone" → "HIGH Zone": the site is already on screen.
        const short = a.siteName && a.zoneName.startsWith(a.siteName) ? a.zoneName.slice(a.siteName.length).trim() : ''
        this.#zoneNames.set(a.zoneId, short || a.zoneName)
      }
      this.alerts = [...incoming, ...this.alerts].slice(0, MAX_ALERTS)
      this.unread = Math.min(this.unread + incoming.length, 999)
      this.#pendingAlerts = []
    }

    if (this.#pendingOcc.length) {
      const next = { ...this.sites }
      for (const u of this.#pendingOcc) {
        if (!u.siteId) continue
        const cur = next[u.siteId] ?? { count: 0, at: 0, zones: {}, history: [] }
        const zoneKey = u.zoneId ?? u.floor
        const name = u.zoneName ?? (u.zoneId && this.#zoneNames.get(u.zoneId)) ?? u.floor ?? cur.zones[zoneKey ?? '']?.name
        const zones = zoneKey ? { ...cur.zones, [zoneKey]: { count: u.count, name } } : cur.zones
        // A site total in the payload wins; otherwise zone/floor updates roll up and a site-level update is taken as-is.
        const count = u.siteCount ?? (zoneKey ? Object.values(zones).reduce((s, z) => s + z.count, 0) : u.count)
        const last = cur.history.at(-1)
        const history =
          last && u.at - last.at < 2_000
            ? [...cur.history.slice(0, -1), { at: u.at, count }]
            : [...cur.history, { at: u.at, count }].slice(-MAX_POINTS)
        next[u.siteId] = { count, at: u.at, zones, history }
      }
      this.sites = next
      this.#pendingOcc = []
    }

    this.lastEventAt = now
    this.#now = now
  }
}

export const live = new LiveStore()
