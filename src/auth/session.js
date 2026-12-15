const key = 'timora.session'

export function saveSession(session) {
  sessionStorage.setItem(key, JSON.stringify(session))
}

export function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(key))
    if (session?.token && session.expiresAt > Date.now()) return session
    sessionStorage.removeItem(key)
  } catch {
    return null
  }
  return null
}

export function clearSession() {
  sessionStorage.removeItem(key)
}
