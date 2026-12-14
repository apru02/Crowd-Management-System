import { login as loginRequest } from '$lib/api/auth'
import { configureAuth } from '$lib/api/client'

/** Claims we read from the JWT. The token itself is opaque to the rest of the app. */
export interface SessionUser {
  id: string
  email: string
  name: string
  role: string
}

interface Session {
  token: string
  user: SessionUser
  /** Epoch ms */
  expiresAt: number
}

const STORAGE_KEY = 'cms-session'
/** Sign out slightly before the server would reject the token. */
const EXPIRY_SKEW_MS = 30_000

function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1]
    const binary = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

function sessionFromToken(token: string): Session | null {
  const claims = decodeJwt(token)
  if (!claims || typeof claims.exp !== 'number') return null
  return {
    token,
    expiresAt: claims.exp * 1000,
    user: {
      id: String(claims.sub ?? ''),
      email: String(claims.email ?? ''),
      name: String(claims.name ?? claims.email ?? ''),
      role: String(claims.role ?? ''),
    },
  }
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function isLive(s: Session | null): s is Session {
  return !!s && s.expiresAt - EXPIRY_SKEW_MS > Date.now()
}

export type SignOutReason = 'user' | 'expired'

class AuthStore {
  #session = $state<Session | null>(null)
  #timer: ReturnType<typeof setTimeout> | undefined

  /** Why the last sign-out happened (shown once on the login screen). */
  lastSignOutReason = $state<SignOutReason | null>(null)

  user = $derived(this.#session?.user ?? null)
  /** For transports that can't use the fetch client (Socket.IO handshake). Never log it. */
  get token() {
    return this.#session?.token ?? null
  }
  isAuthenticated = $derived(this.#session !== null)

  constructor() {
    const stored = readStoredToken()
    const session = stored ? sessionFromToken(stored) : null
    if (isLive(session)) this.#start(session)
    else this.#clearStorage()

    configureAuth({
      getToken: () => this.#session?.token ?? null,
      onUnauthorized: () => this.signOut('expired'),
    })
  }

  async signIn(email: string, password: string, remember: boolean) {
    const { token } = await loginRequest(email, password)
    const session = token ? sessionFromToken(token) : null
    if (!isLive(session)) throw new Error('Received an invalid session from the server.')

    this.#clearStorage()
    ;(remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, token)
    this.lastSignOutReason = null
    this.#start(session)
  }

  signOut(reason: SignOutReason = 'user') {
    if (!this.#session) return
    clearTimeout(this.#timer)
    this.#clearStorage()
    this.#session = null
    this.lastSignOutReason = reason
  }

  #start(session: Session) {
    this.#session = session
    clearTimeout(this.#timer)
    const ms = Math.max(0, session.expiresAt - EXPIRY_SKEW_MS - Date.now())
    // setTimeout caps at ~24.8 days; tokens here live ~1 h.
    this.#timer = setTimeout(() => this.signOut('expired'), Math.min(ms, 2 ** 31 - 1))
  }

  #clearStorage() {
    try {
      localStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* storage unavailable — nothing to clear */
    }
  }
}

export const auth = new AuthStore()
