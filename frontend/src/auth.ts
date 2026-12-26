export type Customer = { id: number; username: string; email: string }
export type Session = { user: Customer | null; csrfToken: string }
type Credentials = { username: string; password: string; email?: string; passwordConfirm?: string }
type ErrorResponse = { error?: string; fields?: Record<string, {message:string}[]> }

export async function getSession(signal?: AbortSignal): Promise<Session> {
  const response = await fetch('/api/auth/session/', {
    headers: { Accept: 'application/json' }, credentials: 'same-origin', signal,
  })
  if (!response.ok) throw new Error(`Unable to check account (HTTP ${response.status}).`)
  return response.json() as Promise<Session>
}

// Keep secrets only in the form while typing. The browser maintains the
// HttpOnly Django session cookie; neither credentials nor session IDs go to localStorage.
async function authPost(endpoint: 'login' | 'register' | 'logout', data: Credentials | Record<string, never>): Promise<Session> {
  const session = await getSession()
  const response = await fetch(`/api/auth/${endpoint}/`, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRFToken': session.csrfToken },
    body: JSON.stringify(data),
  })
  let body: Session | ErrorResponse
  try { body = await response.json() as Session | ErrorResponse }
  catch { throw new Error(`Account request failed (HTTP ${response.status}). Please refresh and retry.`) }
  if (!response.ok) {
    const failure = body as ErrorResponse
    const detail = Object.values(failure.fields ?? {}).flatMap(values => values.map(v=>v.message)).join(' ')
    throw new Error(detail || failure.error || `Account request failed (HTTP ${response.status}).`)
  }
  return body as Session
}

export const signIn = (data: Credentials) => authPost('login', data)
export const register = (data: Credentials) => authPost('register', data)
export const signOut = () => authPost('logout', {})
