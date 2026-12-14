<script lang="ts">
  import { tick } from 'svelte'
  import { Eye, EyeOff, Activity, ChartNoAxesCombined, ListChecks } from '@lucide/svelte'
  import Logo from '$lib/components/brand/Logo.svelte'
  import ThemeToggle from '$lib/components/ThemeToggle.svelte'
  import Alert from '$lib/components/ui/Alert.svelte'
  import Button from '$lib/components/ui/Button.svelte'
  import Checkbox from '$lib/components/ui/Checkbox.svelte'
  import Input from '$lib/components/ui/Input.svelte'
  import { ApiError } from '$lib/api/client'
  import { auth } from '$lib/stores/auth.svelte'
  import { router, safeRedirect } from '$lib/router.svelte'
  import loginPhoto from '$lib/assets/images/login-crowd.webp'

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  let email = $state('')
  let password = $state('')
  let remember = $state(false)
  let showPassword = $state(false)
  let submitting = $state(false)

  let emailError = $state<string>()
  let passwordError = $state<string>()
  let formError = $state<string>()

  let emailEl = $state<HTMLInputElement | null>(null)
  let passwordEl = $state<HTMLInputElement | null>(null)

  const sessionExpired = $derived(auth.lastSignOutReason === 'expired' && !formError)

  function validate() {
    const e = email.trim()
    emailError = !e ? 'Enter your email address.' : !EMAIL_RE.test(e) ? 'Enter a valid email address, like name@company.com.' : undefined
    passwordError = !password ? 'Enter your password.' : undefined
    return !emailError && !passwordError
  }

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault()
    if (submitting) return
    formError = undefined

    if (!validate()) {
      await tick()
      ;(emailError ? emailEl : passwordEl)?.focus()
      return
    }

    submitting = true
    try {
      await auth.signIn(email.trim(), password, remember)
      router.navigate(safeRedirect(router.query.get('next')), { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.kind === 'unauthorized') {
        formError = 'Incorrect email or password. Check your details and try again.'
        password = ''
        await tick()
        passwordEl?.focus()
      } else {
        formError = err instanceof ApiError ? err.message : 'Sign-in failed. Please try again.'
      }
    } finally {
      submitting = false
    }
  }

  const highlights = [
    { icon: Activity, text: 'Live occupancy across sites and zones' },
    { icon: ChartNoAxesCombined, text: 'Footfall, dwell time and demographic trends' },
    { icon: ListChecks, text: 'Entry and exit records for every visit' },
  ]
</script>

<svelte:head>
  <title>Sign in · Crowd Management System</title>
</svelte:head>

<div class="grid min-h-screen bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
  <!-- Form column -->
  <div class="flex min-h-screen flex-col px-6 py-6 sm:px-10 lg:px-14">
    <header class="flex items-center justify-between">
      <Logo variant="stacked" size="md" />
      <ThemeToggle />
    </header>

    <main class="flex flex-1 items-center justify-center py-12">
      <div class="w-full max-w-form">
        <h1 class="text-display text-fg">Welcome back</h1>
        <p class="mt-2 text-body text-fg-muted">Sign in with your work account to view live and historical crowd analytics.</p>

        <div class="mt-8 flex flex-col gap-5">
          {#if formError}
            <Alert tone="danger">{formError}</Alert>
          {:else if sessionExpired}
            <Alert tone="info">Your session has ended. Please sign in again.</Alert>
          {/if}

          <form class="flex flex-col gap-5" novalidate {onsubmit} aria-label="Sign in">
            <Input
              label="Email address"
              type="email"
              name="email"
              size="lg"
              autocomplete="username"
              inputmode="email"
              spellcheck={false}
              autocapitalize="none"
              placeholder="name@company.com"
              required
              bind:value={email}
              bind:ref={emailEl}
              error={emailError}
              oninput={() => (emailError = undefined)}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              size="lg"
              autocomplete="current-password"
              placeholder="Enter your password"
              required
              bind:value={password}
              bind:ref={passwordEl}
              error={passwordError}
              oninput={() => (passwordError = undefined)}
            >
              {#snippet trailing()}
                <button
                  type="button"
                  class="inline-flex size-8 items-center justify-center rounded-sm text-fg-subtle hover:bg-surface-hover hover:text-fg"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onclick={() => (showPassword = !showPassword)}
                >
                  {#if showPassword}<EyeOff class="size-4.5" aria-hidden="true" />{:else}<Eye class="size-4.5" aria-hidden="true" />{/if}
                </button>
              {/snippet}
            </Input>

            <Checkbox label="Keep me signed in on this device" bind:checked={remember} />

            <Button type="submit" size="lg" block loading={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p class="border-t border-line pt-5 text-body-sm text-fg-subtle">
            Accounts are managed by your organisation. Contact your administrator for access or a password reset.
          </p>
        </div>
      </div>
    </main>

    <footer class="flex items-center justify-between text-caption font-normal text-fg-subtle">
      <span>© {new Date().getFullYear()} Crowd Management System</span>
      <span>Authorised use only</span>
    </footer>
  </div>

  <!-- Brand panel: photo blended into Crowd Teal -->
  <aside class="hidden p-3 lg:block">
    <div class="relative isolate flex h-full flex-col justify-end overflow-hidden rounded-xl bg-brand-950 text-white ring-1 ring-black/5 ring-inset dark:ring-white/5">
      <!-- Photo: greyscale, multiplied into teal (CSS background so it never loads on small screens) -->
      <div
        class="login-photo absolute inset-0 -z-10 bg-cover bg-center"
        style="background-image: url({loginPhoto}); background-color: var(--color-brand-700); background-blend-mode: multiply;"
        aria-hidden="true"
      ></div>
      <!-- Tone: deepen edges, keep the middle airy, darken the bottom for text -->
      <div
        class="absolute inset-0 -z-10"
        aria-hidden="true"
        style="background:
          radial-gradient(90% 55% at 15% 0%, color-mix(in oklab, var(--color-brand-300) 18%, transparent) 0%, transparent 70%),
          linear-gradient(to bottom, color-mix(in oklab, var(--color-brand-950) 55%, transparent) 0%, transparent 28%, transparent 42%, color-mix(in oklab, var(--color-brand-950) 82%, transparent) 72%, var(--color-brand-950) 100%);"
      ></div>

      <p class="absolute top-6 right-7 text-caption font-normal text-white/55">
        Photo by
        <a class="underline-offset-2 hover:text-white/80 hover:underline" href="https://unsplash.com/photos/obZx1LjKKjc" target="_blank" rel="noopener noreferrer">Timon Studler</a>
        on Unsplash
      </p>

      <div class="relative max-w-lg p-12 xl:p-14">
        <p class="text-overline text-brand-200 uppercase">Crowd Management System</p>
        <h2 class="mt-3 text-[1.875rem] leading-[2.375rem] font-semibold tracking-[-0.022em] text-balance text-white">
          Know how busy every space is, as it happens.
        </h2>
        <ul class="mt-7 flex flex-col gap-3">
          {#each highlights as h}
            <li class="flex items-center gap-3 text-body text-white/85">
              <span class="flex size-7 shrink-0 items-center justify-center rounded-md bg-white/10 ring-1 ring-white/15 backdrop-blur-sm ring-inset">
                <h.icon class="size-4 text-brand-200" aria-hidden="true" />
              </span>
              {h.text}
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </aside>
</div>

<style>
  /* Slow, barely-there drift so the panel feels alive. Disabled by the global reduced-motion rule. */
  .login-photo {
    animation: login-drift 40s ease-in-out infinite alternate;
    transform-origin: 50% 35%;
  }
  @keyframes login-drift {
    from {
      transform: scale(1.02);
    }
    to {
      transform: scale(1.08) translateY(-1%);
    }
  }
</style>
