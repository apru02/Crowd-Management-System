<!--
  Living style guide. Shows every token and primitive in the current theme.
  Not a product screen: it will move behind a dev-only route once routing lands.
-->
<script lang="ts">
  import { Eye, Users, Clock, ArrowUpRight, Download } from '@lucide/svelte'
  import Logo from '$lib/components/brand/Logo.svelte'
  import LogoMark from '$lib/components/brand/LogoMark.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import Input from '$lib/components/ui/Input.svelte'
  import Card from '$lib/components/ui/Card.svelte'
  import Badge from '$lib/components/ui/Badge.svelte'

  const brandScale = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

  const semantic = [
    { group: 'Surfaces', items: ['canvas', 'surface', 'surface-raised', 'surface-sunken', 'surface-hover'] },
    { group: 'Text', items: ['fg', 'fg-muted', 'fg-subtle'] },
    { group: 'Lines', items: ['line', 'line-strong'] },
    { group: 'Primary', items: ['primary', 'primary-hover', 'primary-soft', 'primary-fg', 'ring'] },
  ]
  const status = ['success', 'warning', 'danger', 'info']
  const chart = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6']

  const typeScale = [
    { token: 'text-display', spec: '30 / 36 · 650 · −2.2%', sample: 'Welcome back' },
    { token: 'text-metric', spec: '32 / 40 · 600 · tabular', sample: '1,284' },
    { token: 'text-title', spec: '24 / 32 · 600', sample: 'Overview' },
    { token: 'text-heading', spec: '18 / 28 · 600', sample: 'Occupancy over time' },
    { token: 'text-subheading', spec: '15 / 22 · 600', sample: 'Live occupancy' },
    { token: 'text-body', spec: '14 / 20 · 400', sample: 'Visitors currently inside the venue.' },
    { token: 'text-body-sm', spec: '13 / 18 · 400', sample: 'Entry 09:42 · Exit 11:05 · 1h 23m' },
    { token: 'text-caption', spec: '12 / 16 · 500', sample: 'vs. yesterday' },
    { token: 'text-overline', spec: '11 / 16 · 600 · +6% · caps', sample: 'Analytics' },
  ]

  const spacing = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]
  const radii = [
    { token: 'rounded-xs', px: 4, use: 'Checkbox' },
    { token: 'rounded-sm', px: 6, use: 'Badge, small button' },
    { token: 'rounded-md', px: 8, use: 'Button, input' },
    { token: 'rounded-lg', px: 12, use: 'Card, menu' },
    { token: 'rounded-xl', px: 16, use: 'Modal, login card' },
  ]
  const shadows = [
    { token: 'shadow-xs', use: 'Cards, buttons' },
    { token: 'shadow-sm', use: 'Hovered card' },
    { token: 'shadow-md', use: 'Dropdowns, popovers' },
    { token: 'shadow-lg', use: 'Modals, toasts' },
  ]

  let email = $state('')
  let password = $state('secret')
</script>

{#snippet section(id: string, eyebrow: string, title: string, intro: string)}
  <div class="mb-6" id={id}>
    <p class="text-overline text-primary-fg uppercase">{eyebrow}</p>
    <h2 class="mt-1 text-heading text-fg">{title}</h2>
    <p class="mt-1 max-w-2xl text-body text-fg-muted">{intro}</p>
  </div>
{/snippet}

{#snippet swatch(token: string)}
  <div class="flex items-center gap-3">
    <span class="size-9 shrink-0 rounded-md ring-1 ring-line ring-inset" style="background: var(--color-{token})"></span>
    <code class="font-mono text-caption text-fg-muted">{token}</code>
  </div>
{/snippet}

<div class="mx-auto flex max-w-content flex-col gap-16 px-8 py-10">
  <!-- Intro -->
  <header class="flex flex-col gap-2">
    <Badge tone="brand" class="self-start">Design system · v1</Badge>
    <h1 class="text-title text-fg">Brand & UI guidelines</h1>
    <p class="max-w-2xl text-body text-fg-muted">
      Tokens and components for the Crowd Management System. Use semantic tokens in product code; the full rules are in
      <code class="font-mono text-body-sm">docs/DESIGN_SYSTEM.md</code>.
    </p>
  </header>

  <!-- Logo -->
  <section>
    {@render section('logo', 'Brand', 'Logo', 'A “C” gauge arc for occupancy, a person at the centre, and an amber live-signal dot in the opening.')}
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div class="flex h-40 items-center justify-center rounded-lg border border-line bg-surface">
        <Logo variant="stacked" size="lg" />
      </div>
      <div class="flex h-40 items-center justify-center rounded-lg border border-line bg-surface">
        <Logo variant="inline" size="md" />
      </div>
      <div class="flex h-40 items-center justify-center gap-6 rounded-lg border border-line bg-surface">
        <LogoMark size={64} />
        <LogoMark size={40} />
        <LogoMark size={24} />
        <LogoMark size={16} />
        <span class="text-fg"><LogoMark size={32} tone="mono" /></span>
      </div>
    </div>
    <div class="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="flex h-24 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200 ring-inset">
        <span class="text-slate-900"><LogoMark size={40} tone="mono" /></span>
      </div>
      <div class="flex h-24 items-center justify-center rounded-lg bg-slate-950">
        <span class="text-white"><LogoMark size={40} tone="mono" /></span>
      </div>
      <div class="flex h-24 items-center justify-center rounded-lg bg-brand-600">
        <span class="text-white"><LogoMark size={40} tone="mono" /></span>
      </div>
      <div class="flex h-24 items-center justify-center rounded-lg bg-brand-50">
        <span class="text-brand-800"><LogoMark size={40} tone="mono" /></span>
      </div>
    </div>
  </section>

  <!-- Colour -->
  <section>
    {@render section('colour', 'Foundations', 'Colour', 'Crowd Teal is the only brand hue. Neutrals are cool slate. Every semantic token has a light and a dark value — switch themes to compare.')}
    <div class="grid grid-cols-11 overflow-hidden rounded-lg ring-1 ring-line">
      {#each brandScale as step}
        <div class="flex h-24 flex-col justify-end p-2" style="background: var(--color-brand-{step})">
          <span class={['font-mono text-caption', step >= 500 ? 'text-white' : 'text-brand-950']}>{step}</span>
        </div>
      {/each}
    </div>

    <div class="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-4">
      {#each semantic as g}
        <div>
          <h3 class="mb-3 text-subheading text-fg">{g.group}</h3>
          <div class="flex flex-col gap-2.5">{#each g.items as t}{@render swatch(t)}{/each}</div>
        </div>
      {/each}
    </div>

    <div class="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
      <div>
        <h3 class="mb-3 text-subheading text-fg">Status</h3>
        <div class="grid grid-cols-4 gap-3">
          {#each status as s}
            <div class="flex flex-col gap-1.5">
              <span class="h-9 rounded-md" style="background: var(--color-{s})"></span>
              <span class="flex h-9 items-center justify-center rounded-md text-caption" style="background: var(--color-{s}-soft); color: var(--color-{s}-fg)">{s}</span>
            </div>
          {/each}
        </div>
      </div>
      <div>
        <h3 class="mb-3 text-subheading text-fg">Data visualisation</h3>
        <div class="grid grid-cols-6 gap-3">
          {#each chart as c, i}
            <div class="flex flex-col gap-1.5">
              <span class="h-9 rounded-md" style="background: var(--color-{c})"></span>
              <code class="font-mono text-caption text-fg-muted">{i + 1}</code>
            </div>
          {/each}
        </div>
        <p class="mt-3 text-body-sm text-fg-muted">
          Male = <span class="font-medium" style="color: var(--color-chart-male)">chart-2</span>, Female =
          <span class="font-medium" style="color: var(--color-chart-female)">chart-4</span>. Series always use this order.
        </p>
      </div>
    </div>
  </section>

  <!-- Typography -->
  <section>
    {@render section('type', 'Foundations', 'Typography', 'Inter Variable for all UI text; JetBrains Mono for IDs and codes. Numbers in metrics and tables use tabular figures.')}
    <div class="divide-y divide-line rounded-lg border border-line bg-surface">
      {#each typeScale as t}
        <div class="grid grid-cols-[12rem_10rem_1fr] items-baseline gap-6 px-5 py-4">
          <code class="font-mono text-caption text-primary-fg">{t.token}</code>
          <span class="text-caption font-normal text-fg-subtle">{t.spec}</span>
          <span class={[t.token, 'text-fg', t.token === 'text-overline' && 'uppercase', t.token === 'text-metric' && 'tabular-nums']}>{t.sample}</span>
        </div>
      {/each}
    </div>
  </section>

  <!-- Spacing / radius / elevation -->
  <section>
    {@render section('space', 'Foundations', 'Spacing, radius & elevation', 'A 4 px grid. Prefer 4 · 8 · 12 · 16 · 20 · 24 · 32. Cards use radius-lg and a hairline border; shadows stay soft.')}
    <div class="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div class="flex flex-col gap-2.5">
        {#each spacing as s}
          <div class="flex items-center gap-3">
            <code class="w-10 font-mono text-caption text-fg-muted">{s}</code>
            <span class="h-3 rounded-xs bg-brand-400" style="width: calc(var(--spacing) * {s})"></span>
            <span class="text-caption font-normal text-fg-subtle">{s * 4}px</span>
          </div>
        {/each}
      </div>
      <div class="grid grid-cols-2 gap-3">
        {#each radii as r}
          <div class="flex flex-col gap-1.5">
            <span class={['h-14 border border-line-strong bg-surface-sunken', r.token]}></span>
            <code class="font-mono text-caption text-fg">{r.token} · {r.px}px</code>
            <span class="text-caption font-normal text-fg-subtle">{r.use}</span>
          </div>
        {/each}
      </div>
      <div class="grid grid-cols-2 gap-4 rounded-lg bg-surface-sunken p-4">
        {#each shadows as s}
          <div class={['flex h-20 flex-col justify-center rounded-lg bg-surface-raised px-3', s.token]}>
            <code class="font-mono text-caption text-fg">{s.token}</code>
            <span class="text-caption font-normal text-fg-subtle">{s.use}</span>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- Components -->
  <section>
    {@render section('components', 'Components', 'Core components', 'Control heights: sm 32 · md 36 (default) · lg 44 (auth forms). One primary button per view.')}
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card title="Buttons" description="Variants and sizes">
        <div class="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary"><Download />Export</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete</Button>
        </div>
        <div class="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button loading>Saving</Button>
          <Button disabled variant="secondary">Disabled</Button>
        </div>
      </Card>

      <Card title="Badges" description="Status and live indicators">
        <div class="flex flex-wrap items-center gap-2">
          <Badge tone="success" dot="live">Live</Badge>
          <Badge tone="brand">Entry</Badge>
          <Badge tone="neutral">Exit</Badge>
          <Badge tone="warning" dot>Near capacity</Badge>
          <Badge tone="danger" dot>Over capacity</Badge>
          <Badge tone="info">Info</Badge>
        </div>
      </Card>

      <Card title="Form fields" description="Label above, helper or error below">
        <div class="grid gap-4">
          <Input label="Email" type="email" placeholder="you@company.com" bind:value={email} hint="Use your work email." />
          <Input label="Password" type="password" bind:value={password} error="Incorrect email or password." />
        </div>
      </Card>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {#each [{ icon: Users, label: 'Live occupancy', value: '1,284', delta: '+12.4%', up: true }, { icon: Eye, label: "Today's footfall", value: '8,902', delta: '+3.1%', up: true }, { icon: Clock, label: 'Avg dwell time', value: '42m', delta: '−4.0%', up: false }] as k}
          <Card>
            <div class="flex items-center justify-between">
              <span class="text-body-sm text-fg-muted">{k.label}</span>
              <span class="flex size-8 items-center justify-center rounded-md bg-primary-soft text-primary-fg"><k.icon class="size-4" /></span>
            </div>
            <p class="mt-3 text-metric text-fg tabular-nums">{k.value}</p>
            <p class="mt-1 flex items-center gap-1 text-caption">
              <span class={k.up ? 'text-success-fg dark:text-success' : 'text-danger-fg dark:text-danger'}>{k.delta}</span>
              <span class="font-normal text-fg-subtle">vs yesterday</span>
            </p>
          </Card>
        {/each}
        <a href="#logo" class="col-span-full inline-flex items-center gap-1 text-body-sm font-medium text-primary-fg hover:underline">
          Back to top <ArrowUpRight class="size-4" />
        </a>
      </div>
    </div>
  </section>
</div>
