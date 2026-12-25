const TOKEN_KEY = 'rra_auth_token'
const USER_KEY = 'rra_auth_user'

export function getAuthToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setAuthSession(token, user) {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function updateStoredUser(partial) {
  const existing = getStoredUser()
  if (!existing || typeof window === 'undefined') return
  localStorage.setItem(USER_KEY, JSON.stringify({ ...existing, ...partial }))
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function buildProtectedFileUrl(kind, id) {
  const token = getAuthToken() || ''
  const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
  const subPath =
    kind === 'leave'
      ? `/files/leave/${id}`
      : kind === 'payslip'
        ? `/files/payslip/${id}`
        : `/files/attendance/${id}`
  return `${apiBase}${subPath}?token=${encodeURIComponent(token)}`
}
