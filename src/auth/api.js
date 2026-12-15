import apiService from '../services/apiService.js'
import { saveSession } from './session.js'

export async function login(email, password) {
  const { token, expires_in, user } = await apiService.post('auth/login/', {
    email: email.trim(), password,
  }, { auth: false })
  const expiresAt = Date.now() + Number(expires_in) * 1000
  if (!token || !user?.email || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    throw new Error('Réponse invalide')
  }
  const session = { token, expiresAt }
  saveSession(session)
  return { session, user }
}

export async function getProfile(signal) {
  const user = await apiService.get('auth/me/', { signal })
  if (!user?.email) throw new Error('Profil invalide')
  return user
}
