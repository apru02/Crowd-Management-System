/** A value remembered in localStorage (chart views, toggles). */
export class Pref<T extends string | boolean> {
  #key: string
  #value = $state() as T

  constructor(key: string, initial: T, allowed?: readonly T[]) {
    this.#key = `cms-pref:${key}`
    let stored: unknown
    try {
      const raw = localStorage.getItem(this.#key)
      stored = raw === null ? undefined : JSON.parse(raw)
    } catch {
      stored = undefined
    }
    const ok = stored !== undefined && typeof stored === typeof initial && (!allowed || allowed.includes(stored as T))
    this.#value = ok ? (stored as T) : initial
  }

  get value() {
    return this.#value
  }
  set value(v: T) {
    this.#value = v
    try {
      localStorage.setItem(this.#key, JSON.stringify(v))
    } catch {
      /* ignore */
    }
  }
}
