import { useState } from 'react'
import { AuthCard, EmailField, PasswordField, SubmitButton } from './auth-ui'

export default function Login() {
  const [message, setMessage] = useState('')

  function submit(event) {
    event.preventDefault()
    setMessage('Mode démonstration. La connexion sera disponible une fois le service activé.')
  }

  return (
    <AuthCard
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
        <SubmitButton>Se connecter</SubmitButton>
        <p role="status" className="text-center leading-6 text-indigo-900 not-empty:mt-4">{message}</p>
      </form>
    </AuthCard>
  )
}
