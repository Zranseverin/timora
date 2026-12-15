import { useState } from 'react'
import { AuthCard, BackToLogin, PasswordField, SubmitButton } from './auth-ui'

export default function ResetPassword() {
  const [status, setStatus] = useState('')

  function submit(event) {
    event.preventDefault()
    const { password, confirmation } = event.currentTarget.elements
    if (password.value !== confirmation.value) {
      setStatus('mismatch')
      confirmation.focus()
      return
    }
    setStatus('done')
  }

  return (
    <AuthCard
      title="Nouveau mot de passe"
      description="Pour cette démonstration, utilisez un mot de passe fictif d’au moins 8 caractères. Aucune modification ne sera enregistrée."
    >
      <title>Nouveau mot de passe | TIMORA</title>
      {status === 'done' ? (
        <p role="status" className="mt-6 rounded-lg bg-indigo-50 p-4 leading-6 text-indigo-900">
          Les mots de passe correspondent. La simulation est terminée.
        </p>
      ) : (
        <form onSubmit={submit} onChange={() => setStatus('')}>
          <PasswordField id="password" label="Nouveau mot de passe" minLength={8} />
          <PasswordField
            id="confirmation"
            label="Confirmation du mot de passe"
            minLength={8}
            aria-invalid={status === 'mismatch'}
            aria-describedby="error"
          />
          <p id="error" role="alert" className="text-red-700 not-empty:mt-2">
            {status === 'mismatch' && 'Les deux mots de passe ne correspondent pas.'}
          </p>
          <SubmitButton>Réinitialiser le mot de passe</SubmitButton>
        </form>
      )}
      <BackToLogin />
    </AuthCard>
  )
}
