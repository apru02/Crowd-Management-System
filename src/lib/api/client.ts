/**
 * Thin fetch wrapper for the Crowd Management backend.
 * - Adds the bearer token for authenticated calls.
 * - Normalises errors into ApiError with a user-safe message.
 * - Never logs request bodies, headers or tokens.
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://hiring-dev.internal.kloudspot.com').replace(
  /\/+$/,
  '',
)

const TIMEOUT_MS = 15_000

export type ApiErrorKind = 'unauthorized' | 'forbidden' | 'rate_limited' | 'network' | 'timeout' | 'server' | 'client'

export class ApiError extends Error {
  readonly status: number
  readonly kind: ApiErrorKind

  constructor(kind: ApiErrorKind, status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }
}

/** Token provider + 401 hook are injected by the auth store to avoid a circular import. */
let getToken: () => string | null = () => null
let onUnauthorized: () => void = () => {}

export function configureAuth(opts: { getToken: () => string | null; onUnauthorized: () => void }) {
  getToken = opts.getToken
  onUnauthorized = opts.onUnauthorized
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  /** Attach the bearer token (default true). */
  auth?: boolean
  signal?: AbortSignal
  /** Override the default 15 s timeout (analytics queries can be slow). */
  timeoutMs?: number
}

export async function request<T>(path: string, { method = 'GET', body, auth = true, signal, timeoutMs = TIMEOUT_MS }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const timeout = AbortSignal.timeout(timeoutMs)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combined,
    })
  } catch (err) {
    if (signal?.aborted) throw err // caller cancelled — let them handle it
    if (timeout.aborted) throw new ApiError('timeout', 0, 'The server took too long to respond. Please try again.')
    throw new ApiError('network', 0, 'Can’t reach the server. Check your connection and try again.')
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const serverMessage: string | undefined = data?.errorMessage ?? data?.message ?? data?.error
    if (res.status === 401) {
      if (auth) onUnauthorized()
      throw new ApiError('unauthorized', 401, serverMessage || 'You are not signed in.')
    }
    if (res.status === 429) {
      throw new ApiError('rate_limited', 429, 'Too many attempts. Please wait a minute and try again.')
    }
    if (res.status >= 500) {
      throw new ApiError('server', res.status, 'Something went wrong on our side. Please try again shortly.')
    }
    if (res.status === 403) {
      throw new ApiError('forbidden', 403, serverMessage || 'You don’t have permission to do that.')
    }
    throw new ApiError('client', res.status, serverMessage || 'The request could not be completed.')
  }

  return data as T
}
