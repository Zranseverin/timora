import { useState } from 'react'
import background from '../assets/lycee.png'
import { AuthCard, BackToLogin, EmailField, SubmitButton } from './auth-ui'

export default function ForgotPassword() {
  const [requested, setRequested] = useState(false)

  function submit(event) {
    event.preventDefault()
    setRequested(true)
  }

  return (
    <AuthCard
      background={background}
      title="Mot de passe oublié ?"
      description="Saisissez l’adresse email associée à votre compte TIMORA pour demander un lien de réinitialisation."
    >
      <title>Mot de passe oublié | TIMORA</title>
      <form className="mt-6" onSubmit={submit} onChange={() => setRequested(false)}>
        <EmailField />
        <SubmitButton>Demander un lien</SubmitButton>
      </form>
      <div role="status" className="mt-5 text-center leading-6">
        <p>Mode démonstration. Aucun email ne sera envoyé.</p>
        {requested && (
          <a className="inline-flex min-h-11 items-center font-medium text-indigo-800 underline" href="/reset-password">
            Ouvrir le lien de démonstration
          </a>
        )}
      </div>
      <BackToLogin />
    </AuthCard>
  )
}
