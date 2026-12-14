/** Pure helpers that turn API buckets into chart-ready series. */
import type { DemographicsBucket, OccupancyBucket } from '$lib/api/types'
import { localHour, localWeekday } from '$lib/time'

export type Granularity = 'hour' | 'day'

/** Keep only buckets that start inside [from, to). The API returns an inclusive end hour. */
export function clip<T extends { utc: number }>(buckets: T[] | undefined, from: number, to: number): T[] {
  return (buckets ?? []).filter((b) => b.utc >= from && b.utc < to)
}

/** Average of `pick` over the buckets of each local day. */
export function rollupDaily<T extends { utc: number }>(buckets: T[], dayStarts: number[], pick: (b: T) => number): number[] {
  return dayStarts.map((start, i) => {
    const end = dayStarts[i + 1] ?? Infinity
    const inDay = buckets.filter((b) => b.utc >= start && b.utc < end)
    return inDay.length ? inDay.reduce((s, b) => s + pick(b), 0) / inDay.length : 0
  })
}

export interface OccupancyStats {
  peak: { value: number; utc: number } | null
  average: number
  /** Last bucket with data (for a "latest" reading when the live feed is quiet). */
  latest: { value: number; utc: number } | null
}

export function occupancyStats(buckets: OccupancyBucket[]): OccupancyStats {
  let peak: OccupancyStats['peak'] = null
  let latest: OccupancyStats['latest'] = null
  let sum = 0
  for (const b of buckets) {
    sum += b.avg
    if (b.avg > 0 && (!peak || b.avg > peak.value)) peak = { value: b.avg, utc: b.utc }
    if (b.avg > 0) latest = { value: b.avg, utc: b.utc }
  }
  return { peak, average: buckets.length ? sum / buckets.length : 0, latest }
}

export function genderTotals(buckets: DemographicsBucket[]) {
  let male = 0
  let female = 0
  for (const b of buckets) {
    male += b.male
    female += b.female
  }
  const n = buckets.length || 1
  // Averages of people present per hour across the period.
  return { male: male / n, female: female / n }
}

/** Mean value per weekday (Mon=0) × local hour. null where no bucket fell. */
export function weekdayHourGrid(buckets: OccupancyBucket[], tz: string): (number | null)[][] {
  const sum = Array.from({ length: 7 }, () => new Array(24).fill(0))
  const cnt = Array.from({ length: 7 }, () => new Array(24).fill(0))
  for (const b of buckets) {
    const d = localWeekday(b.utc, tz)
    const h = localHour(b.utc, tz)
    if (d < 0) continue
    sum[d][h] += b.avg
    cnt[d][h]++
  }
  return sum.map((row, d) => row.map((s, h) => (cnt[d][h] ? s / cnt[d][h] : null)))
}

/** Busiest weekday-hour cell. */
export function busiest(grid: (number | null)[][]) {
  let best: { d: number; h: number; v: number } | null = null
  grid.forEach((row, d) =>
    row.forEach((v, h) => {
      if (v !== null && v > 0 && (!best || v > best.v)) best = { d, h, v }
    }),
  )
  return best as { d: number; h: number; v: number } | null
}
