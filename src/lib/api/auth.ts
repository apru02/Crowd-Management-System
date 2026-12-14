import { request } from './client'

export interface LoginResponse {
  token: string
}

/** POST /api/auth/login — returns a JWT (valid ~1 h). 401 on bad credentials. */
export function login(email: string, password: string) {
  return request<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
}
