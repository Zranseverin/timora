import { useState } from 'react'
import api from '../services/apiService'
import { message, useResource } from './school'
import ResourceState from './ResourceState'
import { Plus, Trash2 } from 'lucide-react'
import { courseRange, dailyBreaks, defaultEnd, readEnds } from './courseTime'

function duration(start, end) {
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  return minutes(end) - minutes(start)
}

function Period({ label, name, initial, ends, disabled, clearError, addBreak }) {
  const [slots, setSlots] = useState(() => initial.map(start => ({ start, end: ends[start] })))
  function update(next) {
    setSlots(next)
    clearError()
  }
  return <fieldset disabled={disabled} className="rounded-xl border border-[var(--line)] p-3">
    <legend className="px-2">{label} ({slots.length})</legend>
    {slots.map(({ start, end }, index) => (
      <div key={index} className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1">Début
          <input type="time" name={name} required value={start} aria-label={label + ' cours ' + (index + 1) + ' début'}
            onChange={event => update(slots.map((t, i) => i === index ? { ...t, start: event.target.value } : t))} />
        </label>
        <label className="min-w-0 flex-1">Fin
          <input type="time" name="end" required value={end ?? defaultEnd(start)} aria-label={label + ' cours ' + (index + 1) + ' fin'}
            onChange={event => update(slots.map((t, i) => i === index ? { ...t, end: event.target.value } : t))} />
        </label>
        <button type="button" className="grid size-11 place-items-center"
          aria-label={label + ' – Retirer le cours ' + (index + 1)}
          onClick={() => update(slots.filter((_, i) => i !== index))}>
          <Trash2 size={17} aria-hidden="true" />
        </button>
        {start && duration(start, end ?? defaultEnd(start)) === 15 &&
          <button type="button" className="w-full" onClick={() => {
            addBreak({ debut: start, fin: end })
            update(slots.filter((_, i) => i !== index))
          }}>Convertir ces 15 min en récréation</button>}
      </div>
    ))}
    <button type="button" className="mt-3 flex w-full items-center justify-center gap-2"
      onClick={() => update([...slots, { start: '' }])}>
      <Plus size={17} aria-hidden="true" /> Ajouter un cours
    </button>
  </fieldset>
}

export default function Hours({ account }) {
  const hours = useResource('horaires-cours/')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [breaks, setBreaks] = useState([])
  function addBreak(pause) {
    setError('')
    setBreaks(items => [...items, pause])
  }
  const current = hours.data
  const ends = readEnds(account, current)
  const times = current?.debut_cours.split(',').map(t => t.trim().slice(0, 5)) ?? []
  const morning = current?.nombre_cours_matin
  const missing = hours.error?.status === 404

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const am = fields.getAll('morning')
    const starts = [...am, ...fields.getAll('afternoon')]
    if (!starts.length) return setError('Ajoutez au moins un cours.')
    const finish = fields.getAll('end')
    for (let i = 0; i < starts.length; i++) {
      if (finish[i] <= starts[i]) {
        event.currentTarget.querySelectorAll('[name=end]')[i].focus()
        return setError('L’heure de fin doit être après ' + starts[i] + '.')
      }
      if (i && starts[i] < finish[i - 1]) {
        event.currentTarget.querySelectorAll('input[type=time]')[2 * i].focus()
        return setError('Le cours précédent se termine à ' + finish[i - 1] + '.')
      }
    }
    const pauses = [...breaks].sort((a, b) => a.debut.localeCompare(b.debut))
    for (const [i, { debut, fin }] of pauses.entries()) {
      if (fin <= debut) return setError('La récréation doit se terminer après son début.')
      if (i && pauses[i - 1].fin > debut) return setError('Deux récréations se chevauchent.')
      const conflict = starts.findIndex((start, j) => start < fin && debut < finish[j])
      if (conflict >= 0) return setError('La récréation chevauche le cours de ' + starts[conflict] + ' à ' + finish[conflict] + '. Modifiez ce cours ou retirez-le.')
    }
    setBusy(true)
    setError('')
    try {
      const result = await api.post('horaires-cours/', {
        debut_cours: starts.join(', '), fin_cours: finish.join(', '), nombre_cours_matin: am.length, pauses,
      })
      if (!result?.fin_cours) throw new Error('Le serveur n’a pas confirmé les heures de fin. Réessayez après la mise à jour.')
      hours.update(result)
      setBreaks([])
      setEditing(false)
      setSaved(true)
    } catch (err) { setError(message(err)) }
    finally { setBusy(false) }
  }

  return <article className="max-w-3xl">
    <h2>Horaires de l’établissement</h2>
    <p className="mb-2">Le mercredi, les cours s’arrêtent après la matinée. L’après-midi est réservé au sport et aux interclasses.</p>
    {current && !current.fin_cours && <p>Vérifiez et enregistrez les heures de fin pour les partager avec l’établissement.</p>}
    {saved && <p role="status">Horaires enregistrés.</p>}
    {hours.error?.status === 403 ?
      <div role="alert">Accès aux horaires refusé. Un compte administrateur de l’établissement est requis.
        <button className="action ml-2" onClick={hours.retry}>Réessayer</button>
      </div> : !missing && <ResourceState resource={hours} />}
    {current && !editing && <>
      <dl className="my-4 grid gap-4 md:grid-cols-2">
        {[['Matin', times.slice(0, morning)], ['Après-midi', times.slice(morning)]].map(([label, slots]) =>
          <div key={label}>
            <dt className="mb-2 font-semibold">{label}</dt>
            <dd className="flex flex-wrap gap-2">{slots.length ? slots.map(time =>
              <span key={time} className="rounded-lg bg-[var(--soft)] px-3 py-2 text-[var(--accent)]">{courseRange(time, ends)}</span>
            ) : 'Aucun cours'}</dd>
          </div>)}
      </dl>
      {dailyBreaks(times, ends, morning, current.pauses).map(({ debut, fin, label }) => <p className="mb-3" key={debut}>
        {label} · {courseRange(debut, { [debut]: fin })} · {duration(debut, fin)} min
      </p>)}
      <button className="action primary" onClick={() => {
        setBreaks(current.pauses ?? [])
        setEditing(true)
        setSaved(false)
      }}>Modifier les horaires</button>
    </>}
    {(missing || editing) && <form onSubmit={submit}>
      <p>Modifiez le début et la fin de chaque cours, par exemple 07h05 - 07h50.</p>
      <div className="grid items-start gap-4 min-[1100px]:grid-cols-2">
        <Period addBreak={addBreak} ends={ends} label="Matin" name="morning" initial={missing ? [''] : times.slice(0, morning)}
          disabled={busy} clearError={() => setError('')} />
        <Period addBreak={addBreak} ends={ends} label="Après-midi" name="afternoon" initial={times.slice(morning)}
          disabled={busy} clearError={() => setError('')} />
      </div>
      <fieldset disabled={busy} className="rounded-xl border border-[var(--line)] p-3">
        <legend className="px-2">Récréations</legend>
        <p className="w-full">La pause de midi est calculée automatiquement entre la fin de la matinée et la reprise des cours. Saisissez uniquement les récréations.</p>
        {breaks.map(({ debut, fin }, index) => <div key={index} className="flex flex-wrap items-end gap-2">
          {['debut', 'fin'].map(key => <label key={key} className="min-w-0 flex-1">
            {key === 'debut' ? 'Début' : 'Fin'}
            <input type="time" required value={breaks[index][key]} onChange={e => {
              setError('')
              setBreaks(breaks.map((item, i) => index === i ? { ...item, [key]: e.target.value } : item))
            }} />
          </label>)}
          {fin > debut && debut && <span className="py-3">{duration(debut, fin)} min</span>}
          <button type="button" className="grid size-11 place-items-center" aria-label={'Retirer la récréation ' + (index + 1)}
            onClick={() => { setError(''); setBreaks(breaks.filter((_, i) => i !== index)) }}>
            <Trash2 size={17} aria-hidden="true" />
          </button>
        </div>)}
        <button type="button" className="mt-2 flex items-center gap-2"
          onClick={() => addBreak(breaks.length ? { debut: '', fin: '' } : { debut: '10:00', fin: '10:15' })}>
          <Plus size={17} aria-hidden="true" /> Ajouter une récréation
        </button>
      </fieldset>
      {error && <div role="alert" className="plan-warning">{error}</div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {current && <button type="button" className="action" disabled={busy}
          onClick={() => { setEditing(false); setError('') }}>Annuler</button>}
        <button className="action primary" disabled={busy}>Enregistrer les horaires</button>
      </div>
    </form>}
    <a className="mt-5 inline-block" href="#parametres">Retour à l’emploi du temps</a>
  </article>
}
