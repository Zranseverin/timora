import { useEffect, useState } from 'react'
import background from '../assets/eleves.png'
import api from '../services/apiService'
import { AuthCard, BackToLogin, PasswordField, SubmitButton } from './auth-ui'

const areas = [
  ['region', 'Région', 'regions'],
  ['departement', 'Département', 'departements'],
  ['sous_prefecture', 'Sous-préfecture', 'sous-prefectures'],
  ['commune', 'Commune', 'communes'],
]
const lists = [
  ...areas,
  ['civilite', 'Civilité', 'civilites'],
  ['ville', 'Ville', 'villes'],
  ['etablissement_type', 'Type', 'etablissement-types'],
]
const style = 'mt-2 block h-12 w-full rounded-md border border-slate-300 bg-[#eaf2ff] px-3 text-base font-normal text-slate-950 focus:outline-2 focus:outline-indigo-700 disabled:bg-slate-100 disabled:text-slate-500'

function Field({ label, children, ...props }) {
  return (
    <label className="min-w-0 font-medium">
      <span>{label} {props.required && <span aria-hidden="true" className="text-red-600">*</span>}</span>
      {children ? <select className={style} {...props}>{children}</select>
        : <input className={style} {...props} />}
    </label>
  )
}

const steps = ['Établissement', 'Localisation', 'Administrateur']
const stepColors = ['bg-blue-700 text-white ring-blue-700', 'bg-orange-400 text-orange-950 ring-orange-500', 'bg-slate-600 text-white ring-slate-600']

function Section({ index, step, children }) {
  return (
    <fieldset hidden={step !== index} disabled={index > step} className="mt-6 min-w-0">
      <legend className="sr-only">{steps[index]}</legend>
      <div className="grid grid-cols-1 gap-5 text-indigo-950 [&_label]:mt-0">
        {children}
      </div>
    </fieldset>
  )
}

function payload(form, school) {
  const etablissement = { ecole_name_id: Number(school.ecole_name_id), etablissement_type: Number(school.etablissement_type), logo: null }
  const user = { photo: null }
  for (const [key, raw] of new FormData(form)) {
    if (key === 'confirmation') continue
    const [group, name] = key.split('.')
    const value = name === 'password' ? raw : raw.trim()
    if (!value) continue
    const target = group === 'user' ? user : etablissement
    target[name] = lists.some(([field]) => field === name) ? Number(value) : value
  }
  return { etablissement, user }
}

function messages(data) {
  if (typeof data === 'string') return data
  if (Array.isArray(data)) return data.map(messages).join(' ')
  if (!data || typeof data !== 'object') return ''
  return Object.entries(data).map(([key, value]) => {
    const label = { etablissement: 'Établissement', user: 'Administrateur', name_compet: 'Nom complet',
      ecole_name_id: 'Nom de l’établissement', etablissement_type: 'Type d’établissement',
      password: 'Mot de passe', code_dsps: 'Code DSPS', detail: '', message: '', non_field_errors: '' }[key] ?? key.replaceAll('_', ' ')
    return [label, messages(value)].filter(Boolean).join(' — ')
  }).join('\n')
}

export default function Register() {
  const [step, setStep] = useState(0)
  const [options, setOptions] = useState({})
  const [attempt, setAttempt] = useState(0)
  const [location, setLocation] = useState({})
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [school, setSchool] = useState(null)
  const [schoolId, setSchoolId] = useState('')
  const [type, setType] = useState('')
  const [schools, setSchools] = useState()
  const selected = schools?.find(item => String(item.ecole_name_id) === schoolId)
  const cities = options.ville?.filter(city => city.commune == null || String(city.commune) === location.commune)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    for (const [key, , path] of lists) {
      api.get(path + '/', { auth: false, signal })
        .then(items => {
          if (!Array.isArray(items)) throw new Error('Liste invalide')
          if (!signal.aborted) setOptions(prev => ({ ...prev, [key]: items }))
        })
        .catch(() => {
          if (!signal.aborted) setOptions(prev => ({ ...prev, [key]: null }))
        })
    }
    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    if (!type) return
    const controller = new AbortController()
    const { signal } = controller
    api.get('auth/registre/etablissements/?etablissement_type=' + encodeURIComponent(type), { auth: false, signal })
      .then(items => {
        if (!Array.isArray(items)) throw new Error('Liste invalide')
        if (!signal.aborted) setSchools(items)
      })
      .catch(() => {
        if (!signal.aborted) setSchools(null)
      })
    return () => controller.abort()
  }, [type, attempt])

  function selectArea(index, value) {
    const next = { ...location, [areas[index][0]]: value }
    delete next.ville
    for (const [key] of areas.slice(index + 1)) delete next[key]
    setLocation(next)
  }

  function goTo(index) {
    setError('')
    setStep(index)
    requestAnimationFrame(() => document.getElementById('signup-progress')?.focus())
  }

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    if (selected?.etablissement_type == null) {
      setError('Sélectionnez un établissement dont le type est renseigné.')
      return
    }
    if (step < steps.length - 1) {
      goTo(step + 1)
      return
    }
    const data = payload(form, selected)
    const confirmation = form.elements.confirmation
    if (confirmation.value !== data.user.password) {
      confirmation.setCustomValidity('Les mots de passe ne correspondent pas.')
      confirmation.reportValidity()
      return
    }
    setPending(true)
    setError('')
    try {
      const result = await api.post('auth/registre/', data, { auth: false, headers: { Accept: 'application/json' } })
      if (result?.etablissement?.id == null && result?.user?.id == null) {
        setError('Réponse inattendue. Vérifiez si vous pouvez vous connecter avant de renouveler la demande.')
        return
      }
      setSchool(result.etablissement?.ecole_name?.libelle || selected.nom)
      window.scrollTo(0, 0)
    } catch (err) {
      if (err.status >= 500) {
        const incident = err.data?.incident
        const reference = /^[a-f0-9]{32}$/i.test(incident) ? ` Référence à transmettre au support : ${incident}` : ''
        setError(`Erreur du serveur (HTTP ${err.status}). Vérifiez si votre compte existe avant de réessayer.${reference}`)
      } else if (err.status) {
        const details = typeof err.data === 'object' && messages(err.data)
        setError(`Demande refusée (HTTP ${err.status}). ${details || 'Vérifiez les informations saisies.'}`)
      } else {
        setError('Aucune confirmation reçue. Vérifiez votre connexion et essayez de vous connecter avant de renvoyer la demande.')
      }
    } finally {
      setPending(false)
    }
  }

  if (school) return (
    <AuthCard background={background} title="Demande envoyée">
      <p role="status">Votre demande d’inscription pour <strong>{school}</strong> a bien été enregistrée.</p>
      <BackToLogin />
    </AuthCard>
  )

  return (
    <AuthCard background={background} title="Inscrire mon établissement"
      description="Les champs marqués d’un astérisque (*) sont obligatoires.">
      <title>Inscription | TIMORA</title>
      <div id="signup-progress" tabIndex={-1} className="mt-6 flex scroll-mt-5 items-center justify-center outline-none">
        {steps.map((label, index) => (
          <span key={label} className="flex items-center">
            {index > 0 && <span aria-hidden="true" className="mx-3 h-px w-10 bg-slate-400 sm:w-14" />}
            <span aria-current={index === step ? 'step' : undefined}
              className={`grid size-6 place-items-center rounded-full text-xs font-bold ${stepColors[index]} ${index === step ? 'ring-2 ring-offset-2' : ''}`}>
              {index + 1}<span className="sr-only"> · {label}</span>
            </span>
          </span>
        ))}
      </div>
      <h2 aria-live="polite" className="mt-3 text-center font-semibold text-indigo-950">
        {steps[step]}
      </h2>
      <form id="signup" name="signup" method="post" autoComplete="on" onSubmit={submit} onChange={event => {
        setError('')
        event.currentTarget.elements.confirmation.setCustomValidity('')
      }}>
        <fieldset disabled={pending} className="min-w-0">
          <Section index={0} step={step}>
            <Field label="Type d’établissement" required value={type} onChange={e => {
              setType(e.target.value)
              setSchoolId('')
              setSchools(undefined)
            }}>
              <option value="">Choisir un type</option>
              {options.etablissement_type?.map(item => <option key={item.id} value={item.id}>{item.libelle}</option>)}
            </Field>
            <Field label="Établissement" required
              value={schoolId} onChange={e => setSchoolId(e.target.value)} disabled={!schools?.length}>
              <option value="">{!type ? 'Choisir d’abord un type' : schools === null ? 'Indisponible' : !schools
                ? 'Chargement…' : schools.length ? 'Choisir un établissement' : 'Aucun établissement disponible'}</option>
              {schools?.map(item => (
                <option key={item.ecole_name_id} value={item.ecole_name_id}>{item.nom}</option>
              ))}
            </Field>
            <Field label="Téléphone" name="etablissement.telephone" type="tel" />
            <Field label="Email" name="etablissement.email" type="email" />
          </Section>
          <Section index={1} step={step}>
            {areas.map(([key, label], index) => {
              const parent = areas[index - 1]?.[0]
              const items = options[key]?.filter(item => !parent || String(item[parent]) === location[parent])
              return (
                <Field key={key} label={label} name={'etablissement.' + key}
                  value={location[key] || ''} onChange={e => selectArea(index, e.target.value)}
                  disabled={!items?.length}>
                  <option value="">{options[key] === null ? 'Indisponible' : !items ? 'Chargement…'
                    : parent && !location[parent] ? 'En attente du choix précédent'
                    : items.length ? 'Sélectionner' : 'Aucun résultat'}</option>
                  {items?.map(item => <option key={item.id} value={item.id}>{item.libelle}</option>)}
                </Field>
              )
            })}
            <Field label="Ville" name="etablissement.ville" disabled={!cities?.length}
              value={location.ville || ''} onChange={e => setLocation({ ...location, ville: e.target.value })}>
              <option value="">{options.ville === null ? 'Indisponible' : !cities ? 'Chargement…'
                : cities.length ? 'Sélectionner' : 'Aucune ville disponible'}</option>
              {cities?.map(item => <option key={item.id} value={item.id}>{item.libelle}</option>)}
            </Field>
          </Section>
          <Section index={2} step={step}>
            <Field label="Civilité" name="user.civilite" disabled={!options.civilite?.length}>
              <option value="">{options.civilite === null ? 'Indisponible' : options.civilite ? 'Sélectionner' : 'Chargement…'}</option>
              {options.civilite?.map(item => <option key={item.id} value={item.id}>{item.libelle}</option>)}
            </Field>
            <Field label="Nom complet" name="user.name_compet" required pattern=".*\S.*" autoComplete="name" />
            <Field label="Téléphone" name="user.tel" type="tel" autoComplete="tel" />
            <Field id="username" label="Email de connexion" name="user.email" type="email" autoComplete="username" required />
            <div><PasswordField id="new-password" name="user.password" autoComplete="new-password" label="Créer un mot de passe" /></div>
            <div><PasswordField id="confirm-password" name="confirmation" autoComplete="new-password" label="Confirmer le mot de passe" /></div>
          </Section>
          {(schools === null || Object.values(options).includes(null)) && (
            <p role="alert" className="mt-4 text-red-700">Certaines listes sont indisponibles.{' '}
              <button type="button" className="min-h-11 cursor-pointer underline" onClick={() => setAttempt(attempt + 1)}>Réessayer</button>
            </p>
          )}
          <p role="alert" className="whitespace-pre-line text-red-700 not-empty:mt-4">{error}</p>
          <SubmitButton disabled={pending || !schools?.length}>
            {step < steps.length - 1 ? 'Suivant' : pending ? 'Envoi en cours…' : 'Envoyer la demande'}
          </SubmitButton>
          {step > 0 && (
            <button type="button" onClick={() => goTo(step - 1)}
              className="mt-2 min-h-11 w-full cursor-pointer text-[#2107ae] hover:underline">
              Étape précédente
            </button>
          )}
        </fieldset>
      </form>
      <BackToLogin />
    </AuthCard>
  )
}
