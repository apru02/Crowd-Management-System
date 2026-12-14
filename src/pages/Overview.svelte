<script lang="ts">
  import {
    Users,
    Footprints,
    Timer,
    TrendingUp,
    ChartArea,
    ChartLine,
    ChartColumn,
    ChartColumnStacked,
    Table2,
    Percent,
    ChartPie,
    ChartBarStacked,
    Radio,
    History,
  } from '@lucide/svelte'
  import Card from '$lib/components/ui/Card.svelte'
  import Badge from '$lib/components/ui/Badge.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import Skeleton from '$lib/components/ui/Skeleton.svelte'
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte'
  import FilterBar from '$lib/components/filters/FilterBar.svelte'
  import KpiCard from '$lib/components/dashboard/KpiCard.svelte'
  import TimeSeriesChart, { type ChartView, type Series } from '$lib/components/charts/TimeSeriesChart.svelte'
  import ChartTable from '$lib/components/charts/ChartTable.svelte'
  import Legend from '$lib/components/charts/Legend.svelte'
  import SplitBar from '$lib/components/charts/SplitBar.svelte'
  import Donut from '$lib/components/charts/Donut.svelte'
  import Heatmap from '$lib/components/charts/Heatmap.svelte'
  import AlertItem from '$lib/components/live/AlertItem.svelte'
  import { getDemographics, getDwell, getEntries, getFootfall, getOccupancy } from '$lib/api/analytics'
  import { Query } from '$lib/data/query.svelte'
  import { clip, rollupDaily, occupancyStats, genderTotals, weekdayHourGrid, busiest, type Granularity } from '$lib/data/rollups'
  import { filters } from '$lib/stores/filters.svelte'
  import { Pref } from '$lib/stores/prefs.svelte'
  import { live } from '$lib/live/live.svelte'
  import { computeDelta, formatCompact, formatDecimal, formatDuration, formatInt } from '$lib/format'
  import {
    DAY,
    addDays,
    formatClock,
    formatDate,
    formatDay,
    formatHour,
    formatHourRange,
    formatWeekdayDay,
    startOfDay,
  } from '$lib/time'

  // ───────── queries (all scoped by the filter row) ─────────
  const site = $derived(filters.siteId)
  const r = $derived(filters.range)
  /** "Today" → "today" mid-sentence; dates keep their capitals. */
  const inSentence = (range: { preset: string; label: string }) =>
    range.preset === 'custom' ? range.label : range.label.toLowerCase()
  const tz = $derived(filters.timezone)
  const cur = () => ({ siteId: site!, fromUtc: r.fromUtc, toUtc: r.toUtc })
  const prev = () => ({ siteId: site!, fromUtc: r.prevFromUtc, toUtc: r.prevToUtc })
  const curKey = (name: string) => (filters.key ? `${name}|${filters.key}` : null)
  const prevKey = (name: string) => (site ? `${name}|${site}|${r.prevFromUtc}|${r.prevToUtc}` : null)

  // Declaration order = request order (analytics calls are queued): current period first.
  const footfall = new Query(() => curKey('footfall'), (signal) => getFootfall(cur(), signal))
  const occ = new Query(() => curKey('occupancy'), (signal) => getOccupancy(cur(), signal))
  const dwell = new Query(() => curKey('dwell'), (signal) => getDwell(cur(), signal))
  const demo = new Query(() => curKey('demographics'), (signal) => getDemographics(cur(), signal))
  const footfallPrev = new Query(() => prevKey('footfall'), (signal) => getFootfall(prev(), signal))
  const occPrev = new Query(() => prevKey('occupancy'), (signal) => getOccupancy(prev(), signal))
  const dwellPrev = new Query(() => prevKey('dwell'), (signal) => getDwell(prev(), signal))

  const all = [footfall, footfallPrev, dwell, dwellPrev, occ, occPrev, demo]
  const anyLoading = $derived(all.some((q) => q.loading))
  const updatedAt = $derived(Math.min(...all.map((q) => q.updatedAt ?? Infinity)))

  function refresh() {
    filters.touch()
    for (const q of all) q.refresh()
  }

  // Empty period → find the most recent activity so we can offer a jump.
  const isEmpty = $derived(footfall.data !== undefined && !footfall.loading && footfall.data.footfall === 0)
  const latest = new Query(
    () => (isEmpty && site ? `latest|${site}` : null),
    (signal) => getEntries({ siteId: site!, fromUtc: Date.now() - 120 * DAY, toUtc: Date.now(), pageNumber: 1, pageSize: 1 }, signal),
  )
  const latestAt = $derived(latest.data?.records[0]?.entryUtc ?? null)

  function viewDay(ts: number) {
    const d = startOfDay(ts, tz)
    filters.setCustom(d, d)
  }
  function viewWeekEnding(ts: number) {
    const d = startOfDay(ts, tz)
    filters.setCustom(addDays(d, -6, tz), d)
  }

  // ───────── derived analytics ─────────
  const occBuckets = $derived(clip(occ.data?.buckets, r.fromUtc, r.toUtc))
  const occPrevBuckets = $derived(clip(occPrev.data?.buckets, r.prevFromUtc, r.prevToUtc))
  const demoBuckets = $derived(clip(demo.data?.buckets, r.fromUtc, r.toUtc))
  const stats = $derived(occupancyStats(occBuckets))
  const prevStats = $derived(occupancyStats(occPrevBuckets))

  // Granularity: hourly for short ranges, daily beyond a week (user can switch).
  const autoGranularity = $derived<Granularity>(r.days > 7 ? 'day' : 'hour')
  let granularityChoice = $state<Granularity | null>(null)
  let lastRangeDays = $state(0)
  $effect(() => {
    if (r.days !== lastRangeDays) {
      lastRangeDays = r.days
      granularityChoice = null
    }
  })
  const granularity = $derived<Granularity>(r.days === 1 ? 'hour' : (granularityChoice ?? autoGranularity))

  const x = $derived(granularity === 'hour' ? occBuckets.map((b) => b.utc) : r.dayStarts)
  const occValues = $derived(granularity === 'hour' ? occBuckets.map((b) => b.avg) : rollupDaily(occBuckets, r.dayStarts, (b) => b.avg))
  const prevDayStarts = $derived(r.dayStarts.map((d) => d - (r.fromUtc - r.prevFromUtc)))
  const occPrevValues = $derived(
    granularity === 'hour' ? occPrevBuckets.map((b) => b.avg) : rollupDaily(occPrevBuckets, prevDayStarts, (b) => b.avg),
  )
  const demoX = $derived(granularity === 'hour' ? demoBuckets.map((b) => b.utc) : r.dayStarts)
  const male = $derived(granularity === 'hour' ? demoBuckets.map((b) => b.male) : rollupDaily(demoBuckets, r.dayStarts, (b) => b.male))
  const female = $derived(granularity === 'hour' ? demoBuckets.map((b) => b.female) : rollupDaily(demoBuckets, r.dayStarts, (b) => b.female))
  const gender = $derived(genderTotals(demoBuckets))

  const grid = $derived(weekdayHourGrid(occBuckets, tz))
  const busiestCell = $derived(busiest(grid))
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  // ───────── formatting by granularity ─────────
  const tick = (ts: number) =>
    granularity === 'day' ? formatDay(ts, tz) : r.days > 1 && formatHour(ts, tz) === '00:00' ? formatDay(ts, tz) : formatHour(ts, tz)
  const title = (ts: number) => (granularity === 'day' ? formatWeekdayDay(ts, tz) : formatHourRange(ts, tz))
  const people = (v: number) => formatDecimal(v)

  // ───────── KPIs ─────────
  const siteLive = $derived(live.forSite(site))
  const footfallDelta = $derived(computeDelta(footfall.data?.footfall, footfallPrev.data?.footfall))
  const dwellDelta = $derived(computeDelta(dwell.data?.avgDwellMinutes, dwellPrev.data?.avgDwellMinutes))
  const peakDelta = $derived(computeDelta(stats.peak?.value, prevStats.peak?.value))

  // ───────── chart view prefs ─────────
  const occView = new Pref<ChartView | 'table'>('occ-view', 'area', ['area', 'line', 'bar', 'table'])
  const occCompare = new Pref<boolean>('occ-compare', true)
  const demoView = new Pref<'stacked' | 'lines' | 'bars' | 'share' | 'table'>('demo-view', 'stacked', ['stacked', 'lines', 'bars', 'share', 'table'])
  const splitView = new Pref<'bar' | 'donut'>('split-view', 'bar', ['bar', 'donut'])

  const occSeries = $derived<Series[]>([{ key: 'occ', label: 'Occupancy', color: 'var(--color-chart-1)', values: occValues }])
  const demoSeries = $derived<Series[]>([
    { key: 'male', label: 'Male', color: 'var(--color-chart-male)', values: male },
    { key: 'female', label: 'Female', color: 'var(--color-chart-female)', values: female },
  ])

  const siteAlerts = $derived(live.alerts.filter((a) => !a.siteId || a.siteId === site).slice(0, 7))
  const zones = $derived(siteLive ? Object.entries(siteLive.zones).sort((a, b) => b[1].count - a[1].count) : [])
  const zoneMax = $derived(Math.max(1, ...zones.map(([, z]) => z.count)))

  // One-line answer to "how is this period going?"
  const insight = $derived.by(() => {
    if (!footfall.data || isEmpty) return null
    const parts: string[] = []
    if (footfallDelta.ratio !== null)
      parts.push(
        `Footfall is ${footfallDelta.direction === 'up' ? 'up' : footfallDelta.direction === 'down' ? 'down' : 'flat'} ${footfallDelta.label.replace(/^[+−]/, '')} ${r.compareLabel.replace(/^vs /, 'compared with ')}.`,
      )
    if (stats.peak)
      parts.push(
        `Busiest ${r.days === 1 ? 'hour' : 'time'}: ${r.days === 1 ? formatHour(stats.peak.utc, tz) : `${formatWeekdayDay(stats.peak.utc, tz)}, ${formatHour(stats.peak.utc, tz)}`} with ${Math.round(stats.peak.value)} people on average.`,
      )
    return parts.join(' ')
  })
</script>

<svelte:head><title>Overview · Crowd Management System</title></svelte:head>

<div class="flex flex-col gap-6">
  <FilterBar loading={anyLoading} updatedAt={isFinite(updatedAt) ? updatedAt : null} onrefresh={refresh}>
    {#snippet extra()}
      {#if r.days > 1}
        <SegmentedControl
          label="Time grouping"
          value={granularity}
          onchange={(v) => (granularityChoice = v)}
          options={[
            { value: 'hour', label: 'Hourly' },
            { value: 'day', label: 'Daily' },
          ]}
        />
      {/if}
    {/snippet}
  </FilterBar>

  {#if isEmpty}
    <div class="flex flex-wrap items-center gap-4 rounded-lg border border-info/25 bg-info-soft px-4 py-3.5" role="status">
      <History class="size-5 shrink-0 text-info-fg" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <p class="text-body-sm font-medium text-info-fg">No visitor activity at {filters.site?.name} for {inSentence(r)}.</p>
        <p class="text-caption font-normal text-info-fg/80">
          {#if latest.loading}Looking for the most recent activity…{:else if latestAt}The most recent recorded activity was on {formatDate(latestAt, tz)}.{:else}No activity found in the last 120 days.{/if}
        </p>
      </div>
      {#if latestAt}
        <div class="flex gap-2">
          <Button size="sm" variant="secondary" onclick={() => viewDay(latestAt)}>View {formatDay(latestAt, tz)}</Button>
          <Button size="sm" onclick={() => viewWeekEnding(latestAt)}>View 7 days to {formatDay(latestAt, tz)}</Button>
        </div>
      {/if}
    </div>
  {:else if insight}
    <p class="-mt-1 text-body text-fg-muted">{insight}</p>
  {/if}

  <!-- KPIs -->
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard
      label="Live occupancy"
      icon={Users}
      value={siteLive ? formatInt(siteLive.count) : stats.latest && r.isLive ? formatInt(Math.round(stats.latest.value)) : '—'}
      unit={siteLive || (stats.latest && r.isLive) ? 'people' : undefined}
      caption={siteLive
        ? `Updated ${formatClock(siteLive.at, tz)}`
        : stats.latest && r.isLive
          ? `Hourly average at ${formatHour(stats.latest.utc, tz)}`
          : 'Waiting for the live feed'}
      trend={siteLive ? siteLive.history.map((h) => h.count) : undefined}
      loading={!siteLive && occ.initialLoading}
    >
      {#snippet badge()}
        {#if siteLive && live.isStreaming}<Badge tone="success" dot="live">Live</Badge>{:else}<Badge tone="neutral">Not live</Badge>{/if}
      {/snippet}
    </KpiCard>

    <KpiCard
      label="Footfall"
      icon={Footprints}
      value={footfall.data ? formatInt(footfall.data.footfall) : '—'}
      unit={footfall.data ? 'entries' : undefined}
      delta={footfallPrev.data ? footfallDelta : null}
      compareLabel={r.compareLabel}
      caption={footfall.error && !footfall.data ? 'Couldn’t load · use Refresh to retry' : r.label}
      loading={footfall.initialLoading}
      dim={footfall.stale}
    />

    <KpiCard
      label="Average dwell time"
      icon={Timer}
      value={dwell.data ? formatDuration(dwell.data.avgDwellMinutes || null) : '—'}
      delta={dwellPrev.data && dwell.data?.dwellRecords ? dwellDelta : null}
      compareLabel={r.compareLabel}
      caption={dwell.error && !dwell.data ? 'Couldn’t load · use Refresh to retry' : dwell.data?.dwellRecords ? `Across ${formatInt(dwell.data.dwellRecords)} visits` : 'No completed visits'}
      loading={dwell.initialLoading}
      dim={dwell.stale}
    />

    <KpiCard
      label="Peak occupancy"
      icon={TrendingUp}
      value={stats.peak ? formatInt(Math.round(stats.peak.value)) : '—'}
      unit={stats.peak ? 'people' : undefined}
      delta={occPrev.data && stats.peak ? peakDelta : null}
      upIsGood={null}
      compareLabel={r.compareLabel}
      caption={occ.error && !occ.data ? 'Couldn’t load · use Refresh to retry' : stats.peak ? `at ${formatHour(stats.peak.utc, tz)}${r.days > 1 ? `, ${formatDay(stats.peak.utc, tz)}` : ''}` : 'No occupancy recorded'}
      trend={occValues.length > 2 ? occValues : undefined}
      trendMark={stats.peak && granularity === 'hour' ? occBuckets.findIndex((b) => b.utc === stats.peak?.utc) : null}
      loading={occ.initialLoading}
      dim={occ.stale}
    />
  </div>

  <!-- Occupancy + live activity -->
  <div class="grid grid-cols-1 gap-4 xl:grid-cols-12">
    <Card
      class="xl:col-span-8"
      title="Occupancy over time"
      description={granularity === 'hour' ? 'Average number of people on site, per hour' : 'Average number of people on site, per day'}
    >
      {#snippet actions()}
        <SegmentedControl
          label="Chart view"
          iconOnly
          bind:value={occView.value}
          options={[
            { value: 'area', label: 'Area chart', icon: ChartArea },
            { value: 'line', label: 'Line chart', icon: ChartLine },
            { value: 'bar', label: 'Bar chart', icon: ChartColumn },
            { value: 'table', label: 'Table', icon: Table2 },
          ]}
        />
      {/snippet}

      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Legend
          items={[
            { label: r.label, color: 'var(--color-chart-1)', kind: occView.value === 'bar' ? 'rect' : 'line' },
            ...(occCompare.value ? [{ label: `Previous period`, color: 'var(--color-chart-6)', kind: 'line' as const }] : []),
            { label: 'Average', color: 'var(--color-fg-muted)', kind: 'dash' as const },
          ]}
        />
        <label class="inline-flex cursor-pointer items-center gap-2 text-caption text-fg-muted select-none">
          <input type="checkbox" bind:checked={occCompare.value} class="size-3.5 accent-(--color-primary)" />
          Compare with previous period
        </label>
      </div>

      {#if occ.initialLoading}
        <Skeleton class="h-[280px] w-full rounded-md" />
      {:else if occ.error && !occ.data}
        {@render failed(occ.error, () => occ.refresh())}
      {:else if occView.value === 'table'}
        <ChartTable
          caption="Occupancy over time"
          columns={[{ label: granularity === 'hour' ? 'Hour' : 'Day' }, { label: 'Average people', align: 'right' }, ...(occCompare.value ? [{ label: 'Previous period', align: 'right' as const }] : [])]}
          rows={x.map((ts, i) => [title(ts), people(occValues[i] ?? 0), ...(occCompare.value ? [people(occPrevValues[i] ?? 0)] : [])])}
        />
      {:else}
        <TimeSeriesChart
          {x}
          series={occSeries}
          view={occView.value}
          compare={occCompare.value && occPrevBuckets.length ? { label: 'Previous period', values: occPrevValues } : null}
          reference={stats.average > 0 ? { label: 'Average', value: granularity === 'hour' ? stats.average : occValues.reduce((a, b) => a + b, 0) / (occValues.length || 1) } : null}
          markPeak
          {granularity}
          {tz}
          formatTick={tick}
          formatTitle={title}
          formatValue={people}
          formatAxis={formatCompact}
          dim={occ.stale}
          ariaLabel="Occupancy over time for {filters.site?.name}, {r.label}"
        />
      {/if}
    </Card>

    <Card class="flex flex-col xl:col-span-4" title="Live activity" description="Entries and exits as they happen">
      {#snippet actions()}
        {#if live.isStreaming}<Badge tone="success" dot="live">Live</Badge>{:else}<Badge tone="neutral">Idle</Badge>{/if}
      {/snippet}

      {#if zones.length}
        <div class="mb-4 flex flex-col gap-2.5 rounded-md bg-surface-sunken p-3">
          <p class="text-caption text-fg-muted">Live occupancy by zone</p>
          {#each zones as [id, z] (id)}
            <div class="flex items-center gap-3 text-body-sm">
              <span class="w-28 truncate text-fg-muted" title={z.name}>{z.name ?? id}</span>
              <span class="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                <span class="block h-full rounded-full bg-(--color-chart-1) transition-[width] duration-500" style="width:{(z.count / zoneMax) * 100}%"></span>
              </span>
              <span class="w-10 text-right font-semibold text-fg tabular-nums">{formatInt(z.count)}</span>
            </div>
          {/each}
        </div>
      {/if}

      {#if siteAlerts.length}
        <ul class="-my-1 divide-y divide-line">
          {#each siteAlerts as a (a.id)}
            <li><AlertItem alert={a} {tz} compact /></li>
          {/each}
        </ul>
      {:else}
        <div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <span class="flex size-10 items-center justify-center rounded-lg bg-surface-sunken text-fg-subtle"><Radio class="size-5" aria-hidden="true" /></span>
          <p class="text-body-sm font-medium text-fg">Waiting for live events</p>
          <p class="max-w-64 text-caption font-normal text-fg-muted">
            {live.connection === 'connected' ? 'Connected. Entry and exit alerts will appear here as they arrive.' : 'Connecting to the live feed…'}
          </p>
        </div>
      {/if}

      <div class="mt-auto pt-4">
        <Button variant="secondary" size="sm" block onclick={() => (live.drawerOpen = true)}>View all alerts</Button>
      </div>
    </Card>
  </div>

  <!-- Demographics -->
  <div class="grid grid-cols-1 gap-4 xl:grid-cols-12">
    <Card
      class="xl:col-span-8"
      title="Demographics over time"
      description={demoView.value === 'share' ? 'Share of people on site by gender' : 'Average people on site by gender'}
    >
      {#snippet actions()}
        <SegmentedControl
          label="Chart view"
          iconOnly
          bind:value={demoView.value}
          options={[
            { value: 'stacked', label: 'Stacked area', icon: ChartArea },
            { value: 'lines', label: 'Lines', icon: ChartLine },
            { value: 'bars', label: 'Stacked bars', icon: ChartColumnStacked },
            { value: 'share', label: 'Share of total (100%)', icon: Percent },
            { value: 'table', label: 'Table', icon: Table2 },
          ]}
        />
      {/snippet}

      <Legend
        class="mb-4"
        items={[
          { label: 'Male', color: 'var(--color-chart-male)', kind: demoView.value === 'lines' ? 'line' : 'rect' },
          { label: 'Female', color: 'var(--color-chart-female)', kind: demoView.value === 'lines' ? 'line' : 'rect' },
        ]}
      />

      {#if demo.initialLoading}
        <Skeleton class="h-[280px] w-full rounded-md" />
      {:else if demo.error && !demo.data}
        {@render failed(demo.error, () => demo.refresh())}
      {:else if demoView.value === 'table'}
        <ChartTable
          caption="Demographics over time"
          columns={[{ label: granularity === 'hour' ? 'Hour' : 'Day' }, { label: 'Male', align: 'right' }, { label: 'Female', align: 'right' }, { label: 'Female share', align: 'right' }]}
          rows={demoX.map((ts, i) => {
            const t = (male[i] ?? 0) + (female[i] ?? 0)
            return [title(ts), people(male[i] ?? 0), people(female[i] ?? 0), t ? `${Math.round(((female[i] ?? 0) / t) * 100)}%` : '—']
          })}
        />
      {:else}
        <TimeSeriesChart
          x={demoX}
          series={demoSeries}
          view={demoView.value === 'lines' ? 'line' : demoView.value === 'bars' ? 'bar' : 'area'}
          stacked={demoView.value === 'stacked' || demoView.value === 'bars'}
          percent={demoView.value === 'share'}
          {granularity}
          {tz}
          formatTick={tick}
          formatTitle={title}
          formatValue={people}
          formatAxis={demoView.value === 'share' ? (v) => `${Math.round(v * 100)}%` : formatCompact}
          dim={demo.stale}
          ariaLabel="Demographics over time for {filters.site?.name}, {r.label}"
        />
      {/if}
    </Card>

    <Card class="xl:col-span-4" title="Gender split" description="Average share of people on site">
      {#snippet actions()}
        <SegmentedControl
          label="Split view"
          iconOnly
          bind:value={splitView.value}
          options={[
            { value: 'bar', label: 'Split bar', icon: ChartBarStacked },
            { value: 'donut', label: 'Donut', icon: ChartPie },
          ]}
        />
      {/snippet}
      {#if demo.initialLoading}
        <Skeleton class="h-7 w-full" />
        <Skeleton class="mt-4 h-16 w-full" />
      {:else}
        {@const parts = [
          { key: 'male', label: 'Male', value: gender.male, color: 'var(--color-chart-male)' },
          { key: 'female', label: 'Female', value: gender.female, color: 'var(--color-chart-female)' },
        ]}
        <div class={['transition-opacity duration-300', demo.stale && 'opacity-50']}>
          {#if splitView.value === 'bar'}
            <div class="pt-2">
              <SplitBar {parts} formatValue={(v) => `${formatDecimal(v)} avg`} ariaLabel="Gender split" />
            </div>
          {:else}
            <Donut {parts} centerLabel="avg on site" formatValue={(v) => formatDecimal(v)} ariaLabel="Gender split" />
            <Legend
              class="mt-4 justify-center"
              items={parts.map((p) => ({
                label: p.label,
                color: p.color,
                value: gender.male + gender.female ? `${Math.round((p.value / (gender.male + gender.female)) * 100)}%` : '—',
              }))}
            />
          {/if}
          <p class="mt-5 border-t border-line pt-4 text-caption font-normal text-fg-subtle">
            Based on hourly averages of people present, {inSentence(r)}.
          </p>
        </div>
      {/if}
    </Card>
  </div>

  <!-- Weekly pattern -->
  <Card
    title="Busiest times"
    description={r.days >= 2 ? `Average people on site by weekday and hour · ${r.days} days` : 'Average people on site by weekday and hour'}
  >
    {#snippet actions()}
      {#if busiestCell && r.days >= 2}
        <span class="text-caption font-normal text-fg-muted">
          Busiest: <span class="font-semibold text-fg">{DAYS[busiestCell.d]} {String(busiestCell.h).padStart(2, '0')}:00</span>
          · {formatInt(Math.round(busiestCell.v))} people
        </span>
      {/if}
    {/snippet}
    {#if occ.initialLoading}
      <Skeleton class="h-[190px] w-full rounded-md" />
    {:else if r.days < 2}
      <p class="py-6 text-center text-body-sm text-fg-muted">Choose a range of 2 days or more to see weekly patterns.</p>
    {:else}
      <div class={['transition-opacity duration-300', occ.stale && 'opacity-50']}>
        <Heatmap values={grid} formatValue={(v) => formatInt(Math.round(v))} valueLabel="people on average" ariaLabel="Average occupancy by weekday and hour" />
      </div>
    {/if}
  </Card>
</div>

{#snippet failed(message: string, retry: () => void)}
  <div class="flex h-[280px] flex-col items-center justify-center gap-3 rounded-md border border-dashed border-line text-center">
    <p class="text-body-sm text-fg-muted">{message}</p>
    <Button size="sm" variant="secondary" onclick={retry}>Try again</Button>
  </div>
{/snippet}
