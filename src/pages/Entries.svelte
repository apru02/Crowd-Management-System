<script lang="ts">
  import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, Inbox, LoaderCircle } from '@lucide/svelte'
  import Badge from '$lib/components/ui/Badge.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import Skeleton from '$lib/components/ui/Skeleton.svelte'
  import FilterBar from '$lib/components/filters/FilterBar.svelte'
  import { getEntries } from '$lib/api/analytics'
  import type { EntryRecord } from '$lib/api/types'
  import { Query } from '$lib/data/query.svelte'
  import { filters } from '$lib/stores/filters.svelte'
  import { router } from '$lib/router.svelte'
  import { formatDuration, formatInt, initials } from '$lib/format'
  import { DAY, addDays, formatDate, formatDay, formatDateTime, startOfDay } from '$lib/time'

  const SIZES = [25, 50, 100] as const

  const site = $derived(filters.siteId)
  const r = $derived(filters.range)
  /** "Today" → "today" mid-sentence; dates keep their capitals. */
  const inSentence = (range: { preset: string; label: string }) =>
    range.preset === 'custom' ? range.label : range.label.toLowerCase()
  const tz = $derived(filters.timezone)

  const pageSize = $derived.by(() => {
    const s = Number(router.query.get('size'))
    return (SIZES as readonly number[]).includes(s) ? s : 25
  })
  const page = $derived(Math.max(1, Math.floor(Number(router.query.get('page')) || 1)))

  const keyFor = (p: number) => (filters.key ? `entries|${filters.key}|${pageSize}|${p}` : null)
  const fetchPage = (p: number, signal: AbortSignal) =>
    getEntries({ siteId: site!, fromUtc: r.fromUtc, toUtc: r.toUtc, pageNumber: p, pageSize }, signal)

  const entries = new Query(() => keyFor(page), (signal) => fetchPage(page, signal))
  // Warm the next page in the background (the API takes a few seconds per page).
  const nextPage = new Query(
    () => (entries.data && !entries.loading && page < entries.data.totalPages ? keyFor(page + 1) : null),
    (signal) => fetchPage(page + 1, signal),
  )
  void nextPage

  const data = $derived(entries.data)
  const total = $derived(data?.totalRecords ?? 0)
  const totalPages = $derived(Math.max(1, data?.totalPages ?? 1))
  const firstRow = $derived(total ? (Math.min(page, totalPages) - 1) * pageSize + 1 : 0)
  const lastRow = $derived(Math.min(total, firstRow + (data?.records.length ?? 0) - 1))

  const latest = new Query(
    () => (data && !entries.loading && total === 0 && site ? `latest|${site}` : null),
    (signal) => getEntries({ siteId: site!, fromUtc: Date.now() - 120 * DAY, toUtc: Date.now(), pageNumber: 1, pageSize: 1 }, signal),
  )
  const latestAt = $derived(latest.data?.records[0]?.entryUtc ?? null)

  function setQuery(changes: Record<string, string | null>) {
    const q = new URLSearchParams(router.search)
    for (const [k, v] of Object.entries(changes)) v === null ? q.delete(k) : q.set(k, v)
    router.navigate(`${router.path}?${q}`, { replace: false })
  }
  const goTo = (p: number) => setQuery({ page: String(Math.min(Math.max(1, p), totalPages)) })

  function refresh() {
    filters.touch()
    entries.refresh()
  }

  // Page buttons: 1 … 4 5 6 … 3998
  const pages = $derived.by(() => {
    const out: (number | '…')[] = []
    const add = (p: number) => out.push(p)
    const lo = Math.max(2, page - 1)
    const hi = Math.min(totalPages - 1, page + 1)
    add(1)
    if (lo > 2) out.push('…')
    for (let p = lo; p <= hi; p++) add(p)
    if (hi < totalPages - 1) out.push('…')
    if (totalPages > 1) add(totalPages)
    return out
  })

  // "Dubai Mall HIGH Zone" → "High zone"
  function zoneLabel(name: string) {
    const stripped = filters.site ? name.replace(filters.site.name, '').trim() : name
    const s = stripped || name
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
  }

  const severityTone = (s: string) => (s === 'high' ? 'danger' : s === 'medium' ? 'warning' : 'neutral') as 'danger' | 'warning' | 'neutral'

  function exportCsv() {
    if (!data) return
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header = ['Visitor', 'Person ID', 'Gender', 'Zone', 'Security level', `Entry (${tz})`, `Exit (${tz})`, 'Dwell (minutes)']
    const rows = data.records.map((e: EntryRecord) => [
      e.personName,
      e.personId,
      e.gender ?? '',
      e.zoneName,
      e.severity,
      formatDateTime(e.entryUtc, tz, true),
      e.exitUtc ? formatDateTime(e.exitUtc, tz, true) : '',
      e.dwellMinutes ?? '',
    ])
    const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `entries-${filters.site?.name.replace(/\W+/g, '-').toLowerCase()}-page-${page}.csv`,
    })
    a.click()
    URL.revokeObjectURL(url)
  }

  function viewDay(ts: number) {
    const d = startOfDay(ts, tz)
    filters.setCustom(d, d)
  }
  void addDays
</script>

<svelte:head><title>Crowd entries · Crowd Management System</title></svelte:head>

<div class="flex flex-col gap-6">
  <FilterBar loading={entries.loading} updatedAt={entries.updatedAt} onrefresh={refresh} />

  <section class="theme-transition overflow-hidden rounded-lg border border-line bg-surface shadow-xs" aria-labelledby="entries-title">
    <header class="flex flex-wrap items-end justify-between gap-4 px-5 pt-5 pb-4">
      <div>
        <h2 id="entries-title" class="text-subheading text-fg">Visitor entries</h2>
        <p class="mt-0.5 text-body-sm text-fg-muted">
          {#if data}
            {formatInt(total)} visits · {r.label}
          {:else}
            Each row is one visit: when the visitor entered, left and how long they stayed
          {/if}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <Badge tone="success" dot>Inside</Badge>
        <span class="text-caption font-normal text-fg-subtle">= no exit recorded yet</span>
        <Button size="sm" variant="secondary" onclick={exportCsv} disabled={!data?.records.length}><Download />Export page</Button>
      </div>
    </header>

    <div class="overflow-x-auto border-t border-line">
      <table class="w-full min-w-[56rem] border-collapse text-body-sm">
        <caption class="sr-only">Visitor entries for {filters.site?.name}, {r.label}, page {page} of {totalPages}</caption>
        <thead class="bg-surface-sunken">
          <tr class="text-left text-caption text-fg-muted">
            <th scope="col" class="px-5 py-2.5 font-medium">Visitor</th>
            <th scope="col" class="px-3 py-2.5 font-medium">Gender</th>
            <th scope="col" class="px-3 py-2.5 font-medium">Zone</th>
            <th scope="col" class="px-3 py-2.5 font-medium">Entry</th>
            <th scope="col" class="px-3 py-2.5 font-medium">Exit</th>
            <th scope="col" class="px-5 py-2.5 text-right font-medium">Dwell time</th>
          </tr>
        </thead>
        <tbody class={['transition-opacity duration-200', entries.stale && 'opacity-50']}>
          {#if entries.initialLoading}
            {#each Array(10) as _, i (i)}
              <tr class="border-t border-line">
                <td class="px-5 py-3"><div class="flex items-center gap-3"><Skeleton class="size-8 rounded-full" /><Skeleton class="h-4 w-36" /></div></td>
                <td class="px-3 py-3"><Skeleton class="h-4 w-16" /></td>
                <td class="px-3 py-3"><Skeleton class="h-4 w-28" /></td>
                <td class="px-3 py-3"><Skeleton class="h-4 w-28" /></td>
                <td class="px-3 py-3"><Skeleton class="h-4 w-24" /></td>
                <td class="px-5 py-3"><Skeleton class="ml-auto h-4 w-12" /></td>
              </tr>
            {/each}
          {:else if entries.error && !data}
            <tr>
              <td colspan="6" class="px-5 py-16 text-center">
                <p class="text-body-sm text-fg-muted">{entries.error}</p>
                <Button size="sm" variant="secondary" class="mt-3" onclick={() => entries.refresh()}>Try again</Button>
              </td>
            </tr>
          {:else if data && !data.records.length}
            <tr>
              <td colspan="6" class="px-5 py-16">
                <div class="flex flex-col items-center gap-2 text-center">
                  <span class="flex size-10 items-center justify-center rounded-lg bg-surface-sunken text-fg-subtle"><Inbox class="size-5" aria-hidden="true" /></span>
                  <p class="text-body-sm font-medium text-fg">No visits recorded for {inSentence(r)}</p>
                  <p class="text-caption font-normal text-fg-muted">
                    {#if latestAt}The most recent activity at {filters.site?.name} was on {formatDate(latestAt, tz)}.{:else if latest.loading}Looking for recent activity…{:else}Try another site or date range.{/if}
                  </p>
                  {#if latestAt}<Button size="sm" class="mt-2" onclick={() => viewDay(latestAt)}>View {formatDay(latestAt, tz)}</Button>{/if}
                </div>
              </td>
            </tr>
          {:else if data}
            {#each data.records as e (e.personId + e.entryUtc)}
              {@const inside = e.exitUtc === null}
              <tr class="border-t border-line transition-colors hover:bg-surface-hover">
                <td class="px-5 py-2.5">
                  <div class="flex items-center gap-3">
                    <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-caption text-fg-muted ring-1 ring-line">{initials(e.personName)}</span>
                    <div class="min-w-0">
                      <p class="truncate font-medium text-fg">{e.personName}</p>
                      <p class="truncate font-mono text-[11px] text-fg-subtle" title={e.personId}>{e.personId.slice(0, 8)}</p>
                    </div>
                  </div>
                </td>
                <td class="px-3 py-2.5">
                  {#if e.gender}
                    <span class="inline-flex items-center gap-1.5 text-fg-muted capitalize">
                      <span class="size-2 rounded-full" style="background: var(--color-chart-{e.gender === 'female' ? 'female' : 'male'})"></span>{e.gender}
                    </span>
                  {:else}<span class="text-fg-subtle">—</span>{/if}
                </td>
                <td class="px-3 py-2.5">
                  <div class="flex items-center gap-2">
                    <span class="text-fg">{zoneLabel(e.zoneName)}</span>
                    <Badge tone={severityTone(e.severity)}>{e.severity}</Badge>
                  </div>
                </td>
                <td class="px-3 py-2.5 whitespace-nowrap text-fg tabular-nums">{formatDateTime(e.entryUtc, tz)}</td>
                <td class="px-3 py-2.5 whitespace-nowrap tabular-nums">
                  {#if inside}<Badge tone="success" dot>Inside</Badge>{:else}<span class="text-fg">{formatDateTime(e.exitUtc!, tz)}</span>{/if}
                </td>
                <td class="px-5 py-2.5 text-right whitespace-nowrap tabular-nums">
                  {#if e.dwellMinutes != null}<span class="font-medium text-fg">{formatDuration(e.dwellMinutes)}</span>{:else}<span class="text-fg-subtle">—</span>{/if}
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>

    <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
      <div class="flex items-center gap-3 text-body-sm text-fg-muted">
        {#if total}
          <span>Showing <span class="font-medium text-fg tabular-nums">{formatInt(firstRow)}–{formatInt(lastRow)}</span> of <span class="font-medium text-fg tabular-nums">{formatInt(total)}</span></span>
        {/if}
        {#if entries.stale}<LoaderCircle class="size-4 animate-spin text-fg-subtle" aria-label="Loading" />{/if}
      </div>

      <div class="flex items-center gap-4">
        <label class="flex items-center gap-2 text-body-sm text-fg-muted">
          Rows per page
          <select
            class="h-8 rounded-md border border-line-strong bg-surface px-2 text-body-sm text-fg"
            value={pageSize}
            onchange={(ev) => setQuery({ size: (ev.currentTarget as HTMLSelectElement).value, page: null })}
          >
            {#each SIZES as s (s)}<option value={s}>{s}</option>{/each}
          </select>
        </label>

        <nav class="flex items-center gap-1" aria-label="Pagination">
          {@render pageBtn(ChevronsLeft, 'First page', 1, page <= 1)}
          {@render pageBtn(ChevronLeft, 'Previous page', page - 1, page <= 1)}
          {#each pages as p, i (i)}
            {#if p === '…'}
              <span class="w-6 text-center text-fg-subtle">…</span>
            {:else}
              <button
                type="button"
                onclick={() => goTo(p)}
                aria-current={p === page ? 'page' : undefined}
                class={[
                  'h-8 min-w-8 rounded-md px-2 text-body-sm tabular-nums',
                  p === page ? 'bg-primary font-medium text-fg-on-primary' : 'text-fg-muted hover:bg-surface-hover hover:text-fg',
                ]}>{formatInt(p)}</button
              >
            {/if}
          {/each}
          {@render pageBtn(ChevronRight, 'Next page', page + 1, page >= totalPages)}
          {@render pageBtn(ChevronsRight, 'Last page', totalPages, page >= totalPages)}
        </nav>
      </div>
    </footer>
  </section>
</div>

<!-- eslint-disable-next-line @typescript-eslint/no-explicit-any -->
{#snippet pageBtn(Icon: any, label: string, target: number, disabled: boolean)}
  <button
    type="button"
    onclick={() => goTo(target)}
    {disabled}
    aria-label={label}
    title={label}
    class="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-hover hover:text-fg disabled:pointer-events-none disabled:opacity-35"
  >
    <Icon class="size-4" aria-hidden="true" />
  </button>
{/snippet}
