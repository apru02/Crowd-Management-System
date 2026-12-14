/**
 * Timezone-aware date helpers. Every analytics query is in UTC epoch-millis,
 * but "today" / "yesterday" must follow the *site's* local calendar.
 */

export const HOUR = 3_600_000
export const DAY = 86_400_000

const partsFmt = new Map<string, Intl.DateTimeFormat>()
function parts(ts: number, tz: string) {
  let f = partsFmt.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    })
    partsFmt.set(tz, f)
  }
  const out: Record<string, string> = {}
  for (const p of f.formatToParts(ts)) out[p.type] = p.value
  return {
    y: +out.year,
    m: +out.month,
    d: +out.day,
    h: +out.hour,
    min: +out.minute,
    s: +out.second,
    weekday: out.weekday, // Mon, Tue…
  }
}

/** Offset of `tz` from UTC at instant `ts`, in ms (e.g. Dubai → +4h). */
export function tzOffset(ts: number, tz: string): number {
  const p = parts(ts, tz)
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s)
  return asUtc - Math.floor(ts / 1000) * 1000
}

/** UTC instant of local wall-clock time y-m-d hh:00 in `tz`. */
export function zonedTime(y: number, m: number, d: number, tz: string, h = 0): number {
  const guess = Date.UTC(y, m - 1, d, h)
  let ts = guess - tzOffset(guess, tz)
  // Second pass settles DST edges.
  ts = guess - tzOffset(ts, tz)
  return ts
}

export function startOfDay(ts: number, tz: string): number {
  const p = parts(ts, tz)
  return zonedTime(p.y, p.m, p.d, tz)
}

/** Start of the local day `n` days after the day containing `ts` (DST-safe). */
export function addDays(dayStart: number, n: number, tz: string): number {
  return startOfDay(dayStart + n * DAY + 12 * HOUR, tz)
}

/** YYYY-MM-DD of `ts` in `tz` (for URLs and date inputs). */
export function isoDate(ts: number, tz: string): string {
  const p = parts(ts, tz)
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`
}

export function parseIsoDate(s: string | null, tz: string): number | null {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  return zonedTime(+m[1], +m[2], +m[3], tz)
}

export function localHour(ts: number, tz: string) {
  return parts(ts, tz).h
}

/** 0 = Monday … 6 = Sunday */
export function localWeekday(ts: number, tz: string) {
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts(ts, tz).weekday)
}

// ───────────── Formatting (always in the site's timezone) ─────────────

const fmtCache = new Map<string, Intl.DateTimeFormat>()
function fmt(tz: string, opts: Intl.DateTimeFormatOptions) {
  const key = tz + JSON.stringify(opts)
  let f = fmtCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...opts })
    fmtCache.set(key, f)
  }
  return f
}

/** 14:00 */
export const formatHour = (ts: number, tz: string) => fmt(tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ts)
/** 20 Oct */
export const formatDay = (ts: number, tz: string) => fmt(tz, { day: 'numeric', month: 'short' }).format(ts)
/** Tue 20 Oct */
export const formatWeekdayDay = (ts: number, tz: string) =>
  fmt(tz, { weekday: 'short', day: 'numeric', month: 'short' }).format(ts)
/** 20 Oct 2026 */
export const formatDate = (ts: number, tz: string) =>
  fmt(tz, { day: 'numeric', month: 'short', year: 'numeric' }).format(ts)
/** 20 Oct, 14:05:09 */
export const formatDateTime = (ts: number, tz: string, seconds = false) =>
  fmt(tz, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' } : {}),
    hourCycle: 'h23',
  }).format(ts)
/** 14:05:09 */
export const formatClock = (ts: number, tz: string) =>
  fmt(tz, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(ts)

/** "GMT+4" */
export function formatTzOffset(tz: string, at = Date.now()) {
  const p = fmt(tz, { timeZoneName: 'shortOffset' }).formatToParts(at)
  return p.find((x) => x.type === 'timeZoneName')?.value ?? tz
}

/** "Tue 20 Oct, 14:00–15:00" */
export function formatHourRange(ts: number, tz: string) {
  return `${formatWeekdayDay(ts, tz)}, ${formatHour(ts, tz)}–${formatHour(ts + HOUR, tz)}`
}

// ───────────── Date ranges ─────────────

export type RangePreset = 'today' | 'yesterday' | '7d' | '30d' | 'custom'

export const RANGE_PRESETS: { id: Exclude<RangePreset, 'custom'>; label: string; compareLabel: string }[] = [
  { id: 'today', label: 'Today', compareLabel: 'vs yesterday' },
  { id: 'yesterday', label: 'Yesterday', compareLabel: 'vs day before' },
  { id: '7d', label: 'Last 7 days', compareLabel: 'vs previous 7 days' },
  { id: '30d', label: 'Last 30 days', compareLabel: 'vs previous 30 days' },
]

export const MAX_CUSTOM_DAYS = 62

export interface ResolvedRange {
  preset: RangePreset
  fromUtc: number
  toUtc: number
  /** Same-length window immediately before, for comparisons. */
  prevFromUtc: number
  prevToUtc: number
  /** Whole local days covered (1 for today/yesterday). */
  days: number
  /** Start of each local day in the range (for daily rollups). */
  dayStarts: number[]
  label: string
  compareLabel: string
  /** Range includes "now", so data is still changing. */
  isLive: boolean
}

export function resolveRange(
  preset: RangePreset,
  tz: string,
  custom?: { from: number; to: number } | null,
  now = Date.now(),
): ResolvedRange {
  const today = startOfDay(now, tz)
  let from: number, to: number, days: number

  switch (preset) {
    case 'today':
      ;[from, to, days] = [today, now, 1]
      break
    case 'yesterday':
      ;[from, to, days] = [addDays(today, -1, tz), today, 1]
      break
    case '7d':
      ;[from, to, days] = [addDays(today, -6, tz), now, 7]
      break
    case '30d':
      ;[from, to, days] = [addDays(today, -29, tz), now, 30]
      break
    case 'custom': {
      const f = custom?.from ?? today
      const lastDay = Math.max(f, custom?.to ?? f)
      from = f
      to = Math.min(addDays(lastDay, 1, tz), now)
      days = Math.max(1, Math.round((addDays(lastDay, 1, tz) - f) / DAY))
      break
    }
  }

  const dayStarts: number[] = []
  for (let d = from; d < to; d = addDays(d, 1, tz)) dayStarts.push(d)

  const prevFromUtc = addDays(from, -days, tz)
  const prevToUtc = prevFromUtc + (to - from)

  const presetMeta = RANGE_PRESETS.find((p) => p.id === preset)
  const label =
    presetMeta?.label ??
    (days === 1 ? formatDate(from, tz) : `${formatDay(from, tz)} – ${formatDate(addDays(from, days - 1, tz), tz)}`)
  const compareLabel = presetMeta?.compareLabel ?? (days === 1 ? 'vs previous day' : `vs previous ${days} days`)

  return { preset, fromUtc: from, toUtc: to, prevFromUtc, prevToUtc, days, dayStarts, label, compareLabel, isLive: to >= now - 60_000 }
}
