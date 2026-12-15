/**
 * Adapter between raw Socket.IO payloads and the app's live model.
 *
 * The backend contract (from the assignment):
 *  - Alert event: fires on every entry/exit in a zone; carries the action
 *    (entry/exit), zone, site and severity.
 *  - Live occupancy event: current occupancy for a zone or floor.
 *
 * Exact event names and field spellings are not in the Swagger spec, so this
 * module matches them tolerantly. If the backend contract is confirmed, tighten
 * ALERT_EVENT / OCCUPANCY_EVENT and the field lists below — nothing else changes.
 */

export const ALERT_EVENT = /alert/i
export const OCCUPANCY_EVENT = /occupancy|presence|live[_:-]?count/i

export type Severity = 'high' | 'medium' | 'low'

export interface LiveAlert {
  id: string
  at: number
  action: 'entry' | 'exit' | 'other'
  severity: Severity
  siteId?: string
  siteName?: string
  zoneId?: string
  zoneName?: string
  personName?: string
}

export interface OccupancyUpdate {
  at: number
  siteId?: string
  siteName?: string
  zoneId?: string
  zoneName?: string
  floor?: string
  /** The zone's count when a zone is given, otherwise the site's. */
  count: number
  /** Authoritative site total, when the payload carries one alongside a zone count. */
  siteCount?: number
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

/** First defined value among candidate keys (supports one level of nesting: "zone.name"). */
function pick(o: Obj, ...keys: string[]): unknown {
  for (const k of keys) {
    const [a, b] = k.split('.')
    const v = b ? (isObj(o[a]) ? (o[a] as Obj)[b] : undefined) : o[a]
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}
const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : undefined)
const num = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && isFinite(n) ? n : undefined
}

function timestamp(o: Obj): number {
  const v = pick(o, 'ts', 'timestamp', 'time', 'at', 'eventTime', 'utc', 'createdAt', 'occurredAt')
  const n = num(v)
  if (n) return n < 1e12 ? n * 1000 : n // seconds → ms
  const parsed = typeof v === 'string' ? Date.parse(v) : NaN
  return isFinite(parsed) ? parsed : Date.now()
}

function severity(o: Obj): Severity {
  const s = str(pick(o, 'severity', 'level', 'securityLevel', 'priority', 'zone.securityLevel'))?.toLowerCase() ?? ''
  if (/high|critical|severe|3/.test(s)) return 'high'
  if (/med|warn|2/.test(s)) return 'medium'
  return 'low'
}

function action(o: Obj): LiveAlert['action'] {
  const a = str(pick(o, 'action', 'actionType', 'type', 'event', 'direction', 'movement'))?.toLowerCase() ?? ''
  if (a.includes('entry') || a.includes('enter') || a === 'in') return 'entry'
  if (a.includes('exit') || a.includes('leave') || a === 'out') return 'exit'
  return 'other'
}

let seq = 0

export function toAlert(payload: unknown): LiveAlert | null {
  const o = unwrap(payload)
  if (!o) return null
  const at = timestamp(o)
  return {
    id: `${at}-${++seq}`,
    at,
    action: action(o),
    severity: severity(o),
    siteId: str(pick(o, 'siteId', 'site_id', 'site.siteId', 'site.id')),
    siteName: str(pick(o, 'siteName', 'site_name', 'site.name')) ?? (typeof o.site === 'string' ? o.site : undefined),
    zoneId: str(pick(o, 'zoneId', 'zone_id', 'zone.zoneId', 'zone.id')),
    zoneName: str(pick(o, 'zoneName', 'zone_name', 'zone.name')) ?? (typeof o.zone === 'string' ? o.zone : undefined),
    personName: str(pick(o, 'personName', 'person_name', 'name', 'person.name', 'visitorName')),
  }
}

/** One payload may describe a site, a zone, or carry a list of zones. */
export function toOccupancy(payload: unknown): OccupancyUpdate[] {
  const o = unwrap(payload)
  if (!o) return []
  const at = timestamp(o)
  const siteId = str(pick(o, 'siteId', 'site_id', 'site.siteId', 'site.id'))
  const siteName = str(pick(o, 'siteName', 'site_name', 'site.name'))

  const zones = pick(o, 'zones', 'floors')
  if (Array.isArray(zones)) {
    return zones.filter(isObj).flatMap((z) => {
      const count = num(pick(z, 'occupancy', 'count', 'current', 'value', 'liveOccupancy', 'people', 'total'))
      return count === undefined
        ? []
        : [{ at, siteId, siteName, count, zoneId: str(pick(z, 'zoneId', 'id')), zoneName: str(pick(z, 'zoneName', 'name')), floor: str(pick(z, 'floor')) }]
    })
  }

  // Observed `live_occupancy` shape: { ts, siteId, siteOccupancy, zoneId, zoneOccupancy, genderCount }.
  const siteCount = num(pick(o, 'siteOccupancy', 'site_occupancy', 'siteCount'))
  const zoneCount = num(
    pick(o, 'zoneOccupancy', 'zone_occupancy', 'occupancy', 'count', 'current', 'value', 'liveOccupancy', 'people', 'total', 'occupancy.count'),
  )
  const count = zoneCount ?? siteCount
  if (count === undefined) return []
  // Only attribute the count to a zone when it is the zone's own number.
  const zoned = zoneCount !== undefined
  return [
    {
      at,
      siteId,
      siteName,
      count,
      siteCount,
      zoneId: zoned ? str(pick(o, 'zoneId', 'zone_id', 'zone.zoneId', 'zone.id')) : undefined,
      zoneName: zoned ? str(pick(o, 'zoneName', 'zone_name', 'zone.name')) : undefined,
      floor: zoned ? str(pick(o, 'floor', 'floorId')) : undefined,
    },
  ]
}

function unwrap(payload: unknown): Obj | null {
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      return null
    }
  }
  if (!isObj(payload)) return null
  // Common envelopes: { data: {...} } / { payload: {...} }
  const inner = payload.data ?? payload.payload
  return isObj(inner) ? { ...payload, ...inner } : payload
}
