import Layout from '../layout/Layout'
import { getProfile, login } from './api'
import { clearSession, readSession } from './session'
import { useEffect, useState } from 'react'
import background from '../assets/eleves.png'
import { AuthCard, EmailField, PasswordField, SubmitButton } from './auth-ui'

export default function Login() {
  const [message, setMessage] = useState('')

  const [session, setSession] = useState(readSession)
  const [user, setUser] = useState(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    function syncRoute() {
      const path = window.location.pathname.replace(/\/$/, '')
      const privatePage = ['/dashboard', '/profil', '/utilisateurs', '/enseignants', '/emploi-du-temps'].includes(path)
      if (session && user && !privatePage) {
        window.history.replaceState(null, '', '/dashboard')
      } else if (!session && privatePage) {
        window.history.replaceState(null, '', '/login')
      }
    }
    syncRoute()
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [session, user])

  function logout(reason = '') {
    clearSession()
    setSession(null)
    setUser(null)
    setMessage(reason)
  }

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => logout('Session expirée. Veuillez vous reconnecter.'), session.expiresAt - Date.now())
    return () => clearTimeout(timer)
  }, [session])

  useEffect(() => {
    if (!session || user) return
    const controller = new AbortController()
    getProfile(controller.signal)
      .then(profile => {
        if (!controller.signal.aborted) setUser(profile)
      })
      .catch(error => {
        if (controller.signal.aborted) return
        if ([401, 403].includes(error.status)) logout('Veuillez vous reconnecter.')
        else setMessage('Impossible de charger le profil. Rechargez la page pour réessayer.')
      })
    return () => controller.abort()
  }, [session, user])

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const { email, password } = event.currentTarget.elements
    setPending(true)
    setMessage('')
    try {
      const result = await login(email.value, password.value)
      setUser(result.user)
      setSession(result.session)
    } catch (error) {
      setMessage([400, 401, 403].includes(error.status)
        ? 'Connexion refusée. Vérifiez votre adresse email et votre mot de passe.'
        : 'Connexion impossible. Veuillez réessayer dans quelques instants.')
    } finally {
      setPending(false)
    }
  }

  if (session && (user || !message)) return <Layout user={user} onProfileChange={setUser} logout={logout} />
  if (session) {
    return (
      <AuthCard background={background} title="Mon profil">
        <title>Mon profil | TIMORA</title>
        <p role="alert">{message}</p>
        <button type="button" onClick={() => logout()} className="mt-5 min-h-12 w-full cursor-pointer rounded-xl bg-[#2005ad] font-semibold text-white hover:bg-indigo-900">
          Se déconnecter
        </button>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      background={background}
      title="Espace établissement"
      description="TIMORA génère automatiquement les emplois du temps de votre collège ou lycée en tenant compte des disponibilités des enseignants, des salles et des groupes d’élèves."
    >
      <title>Connexion | TIMORA</title>
      <div className="my-5 sm:my-6 flex items-center gap-3 text-xs text-slate-500 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">
        Avec votre adresse email
      </div>

      <form onSubmit={submit} onChange={() => setMessage('')}>
        <EmailField />
        <PasswordField id="password" label="Mot de passe" autoComplete="current-password" />
        <a href="/password-oublier" className="mt-2 ml-auto flex min-h-11 w-fit items-center text-[#2107ae] hover:underline">
          Mot de passe oublié ?
        </a>
        <SubmitButton disabled={pending}>{pending ? 'Connexion en cours…' : 'Se connecter'}</SubmitButton>
        <p role="status" className="text-center leading-6 text-red-700 not-empty:mt-4">{message}</p>
      </form>
      <a href="/inscription" className="mt-3 flex min-h-11 items-center justify-center rounded-xl border border-indigo-200 font-semibold text-[#2107ae] hover:bg-indigo-50">
        Inscrire mon établissement
      </a>
    </AuthCard>
  )
}
