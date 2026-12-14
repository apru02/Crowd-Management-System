const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const oneDp = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const compactFmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const pctFmt = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })

/** 1,284 */
export const formatInt = (n: number) => intFmt.format(n)
/** 112.5 */
export const formatDecimal = (n: number) => oneDp.format(n)
/** 1,284 under 10k, then 12.9K / 4.2M */
export const formatCompact = (n: number) => (Math.abs(n) < 10_000 ? intFmt.format(n) : compactFmt.format(n))
/** 46.2% (input is a fraction) */
export const formatPercent = (fraction: number) => pctFmt.format(fraction)

/** Minutes → "1h 23m" / "42m" / "45s" */
export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null || !isFinite(minutes)) return '—'
  if (minutes < 1) return `${Math.max(0, Math.round(minutes * 60))}s`
  const total = Math.round(minutes)
  const h = Math.floor(total / 60)
  const m = total % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}

export interface Delta {
  /** Relative change as a fraction (0.124 = +12.4%), or null when not comparable. */
  ratio: number | null
  direction: 'up' | 'down' | 'flat'
  label: string
}

export function computeDelta(current: number | null | undefined, previous: number | null | undefined): Delta {
  if (current == null || previous == null || !isFinite(current) || !isFinite(previous) || previous === 0) {
    if (current && !previous) return { ratio: null, direction: 'up', label: 'New' }
    return { ratio: null, direction: 'flat', label: '—' }
  }
  const ratio = (current - previous) / previous
  if (Math.abs(ratio) < 0.0005) return { ratio: 0, direction: 'flat', label: '0%' }
  const sign = ratio > 0 ? '+' : '−'
  return { ratio, direction: ratio > 0 ? 'up' : 'down', label: `${sign}${oneDp.format(Math.abs(ratio) * 100)}%` }
}

export function initials(name: string) {
  return (name || '?')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}
