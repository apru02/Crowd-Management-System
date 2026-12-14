<!--
  Crowd Management System logo mark.
  Concept: a "C" gauge arc (occupancy / crowd) around a person, with a live
  signal dot in the opening. Geometry is on a 32×32 grid — do not alter.
-->
<script lang="ts">
  interface Props {
    /** Rendered size in px. Minimum 16. */
    size?: number
    /** `tile` = full-colour app icon; `mono` = single colour, inherits currentColor. */
    tone?: 'tile' | 'mono'
    /** Accessible name. Pass an empty string when a visible wordmark sits next to it. */
    title?: string
    class?: string
  }

  let { size = 32, tone = 'tile', title = 'Crowd Management System', class: className = '' }: Props = $props()

  const uid = $props.id()
  const gradientId = `cms-mark-${uid}`
</script>

<svg
  viewBox="0 0 32 32"
  width={size}
  height={size}
  class={['shrink-0', className]}
  role={title ? 'img' : undefined}
  aria-label={title || undefined}
  aria-hidden={title ? undefined : 'true'}
>
  {#if tone === 'tile'}
    <defs>
      <linearGradient id={gradientId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop stop-color="var(--color-brand-500)" />
        <stop offset="1" stop-color="var(--color-brand-800)" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="8" fill="url(#{gradientId})" />
  {/if}
  <g fill={tone === 'tile' ? '#fff' : 'currentColor'}>
    <path
      d="M22.89 10.21A9 9 0 1 0 22.89 21.79"
      fill="none"
      stroke={tone === 'tile' ? '#fff' : 'currentColor'}
      stroke-width="3"
      stroke-linecap="round"
    />
    <circle cx="16" cy="16" r="3.25" />
    <circle cx="25" cy="16" r="2" fill={tone === 'tile' ? 'var(--color-amber-300)' : 'currentColor'} />
  </g>
</svg>
