<!--
  Stat tile: label · value · delta vs a named period · optional sparkline.
  Values use proportional figures (tabular only in columns).
-->
<script lang="ts">
  import type { Component, Snippet } from 'svelte'
  import { ArrowUpRight, ArrowDownRight, Minus } from '@lucide/svelte'
  import Skeleton from '$lib/components/ui/Skeleton.svelte'
  import Sparkline from '$lib/components/charts/Sparkline.svelte'
  import type { Delta } from '$lib/format'

  interface Props {
    label: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    icon: Component<any>
    value: string
    unit?: string
    delta?: Delta | null
    /** true: up is good · false: up is bad · null: neutral */
    upIsGood?: boolean | null
    compareLabel?: string
    caption?: string
    trend?: number[]
    trendMark?: number | null
    loading?: boolean
    dim?: boolean
    badge?: Snippet
  }

  let {
    label,
    icon: Icon,
    value,
    unit,
    delta = null,
    upIsGood = true,
    compareLabel,
    caption,
    trend,
    trendMark,
    loading = false,
    dim = false,
    badge,
  }: Props = $props()

  const tone = $derived.by(() => {
    if (!delta || delta.direction === 'flat' || delta.ratio === null) return 'bg-surface-sunken text-fg-muted'
    if (upIsGood === null) return 'bg-info-soft text-info-fg'
    const good = (delta.direction === 'up') === upIsGood
    return good ? 'bg-success-soft text-success-fg' : 'bg-danger-soft text-danger-fg'
  })
</script>

<section class="theme-transition flex min-h-[9.5rem] flex-col rounded-lg border border-line bg-surface p-5 shadow-xs" aria-label={label}>
  <div class="flex items-center justify-between gap-3">
    <h3 class="flex min-w-0 items-center gap-2 text-body-sm font-medium whitespace-nowrap text-fg-muted">
      <span class="flex size-7 items-center justify-center rounded-md bg-primary-soft text-primary-fg"><Icon class="size-4" aria-hidden="true" /></span>
      {label}
    </h3>
    {@render badge?.()}
  </div>

  {#if loading}
    <Skeleton class="mt-4 h-9 w-28" />
    <Skeleton class="mt-3 h-4 w-40" />
  {:else}
    <div class={['mt-3 flex flex-1 items-end justify-between gap-3 transition-opacity duration-300', dim && 'opacity-50']}>
      <div class="min-w-0">
        <p class="text-metric text-fg">
          {value}{#if unit}<span class="ml-1 text-body font-medium text-fg-subtle">{unit}</span>{/if}
        </p>
        <div class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          {#if delta && delta.label !== '—'}
            <span class={['inline-flex h-5 items-center gap-0.5 rounded-full px-1.5 text-caption tabular-nums', tone]}>
              {#if delta.direction === 'up'}<ArrowUpRight class="size-3.5" aria-hidden="true" />{:else if delta.direction === 'down'}<ArrowDownRight class="size-3.5" aria-hidden="true" />{:else}<Minus class="size-3.5" aria-hidden="true" />{/if}
              {delta.label}
            </span>
          {/if}
          {#if caption || compareLabel}
            <span class="text-caption font-normal text-fg-subtle">{delta && delta.label !== '—' ? compareLabel : caption}</span>
          {/if}
        </div>
      </div>
      {#if trend && trend.length > 1}
        <div class="w-24 shrink-0 pb-1"><Sparkline values={trend} mark={trendMark} /></div>
      {/if}
    </div>
  {/if}
</section>
