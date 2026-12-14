export type ThemePreference = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'cms-theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')

function readStored(): ThemePreference {
  const v = localStorage.getItem(STORAGE_KEY)
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
}

class ThemeStore {
  preference = $state<ThemePreference>(readStored())
  #systemDark = $state(media.matches)

  resolved = $derived<'light' | 'dark'>(
    this.preference === 'system' ? (this.#systemDark ? 'dark' : 'light') : this.preference,
  )

  constructor() {
    media.addEventListener('change', (e) => {
      this.#systemDark = e.matches
    })
    $effect.root(() => {
      $effect(() => {
        document.documentElement.classList.toggle('dark', this.resolved === 'dark')
        localStorage.setItem(STORAGE_KEY, this.preference)
      })
    })
  }

  set(pref: ThemePreference) {
    this.preference = pref
  }

  toggle() {
    this.preference = this.resolved === 'dark' ? 'light' : 'dark'
  }
}

export const theme = new ThemeStore()
