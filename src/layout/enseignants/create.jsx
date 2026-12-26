import { useEffect, useRef, useState } from 'react'

import { message } from '../school'

export function TeacherForm({ catalog, teacher = {}, title, save, cancel }) {
  const [ids, setIds] = useState(teacher.subjects ?? [])
  const [saving, setSaving] = useState(false)
  const dialog = useRef(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    fields.name_compet = fields.name_compet.trim()
    if (!fields.name_compet) return setError('Indiquez le nom complet.')
    if (!ids.length) return setError('Choisissez au moins une matière.')
    if (!fields.password) delete fields.password
    setSaving(true)
    try {
      await save({ ...fields, is_active: fields.is_active === 'Actif',
        statut: fields.statut.toLowerCase(), matieres_ids: ids })
    } catch (err) { setError(message(err)) }
    finally { setSaving(false) }
  }

  return <dialog ref={dialog} className="subject-dialog teacher-form" onCancel={e => saving ? e.preventDefault() : cancel()}
    aria-labelledby="teacher-title">
    <h2 id="teacher-title">{title}</h2>
    <form className="grid gap-4" onSubmit={submit} onChange={() => setError('')}>
      <label>Nom complet
        <input required name="name_compet" maxLength={150} defaultValue={teacher.name} autoComplete="off" />
      </label>
      <label>Adresse e-mail
        <input required name="email" type="email" maxLength={190} defaultValue={teacher.email} autoComplete="off" />
      </label>
      <label>Statut enseignant
        <select name="statut" defaultValue={teacher.teacherStatus}>
          <option>Titulaire</option><option>Vacataire</option>
        </select>
      </label>
      <label>Cycle d’enseignement
        <select required name="cycle" defaultValue={teacher.cycle ?? ''}>
          <option value="" disabled>Choisir un cycle</option>
          <option value="college">Collège · 6e à 3e · 18 h/semaine</option>
          <option value="lycee">Lycée · 6e à terminale · 21 h/semaine</option>
        </select>
      </label>
      <small>Les heures au-delà du service normal du cycle sont supplémentaires.</small>
      <label>Compte
        <select name="is_active" defaultValue={teacher.status}>
          <option>Actif</option><option>Inactif</option>
        </select>
      </label>
      <label>{teacher.id ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe'}
        <input name="password" type="password" required={!teacher.id} autoComplete="new-password" />
      </label>
      <fieldset>
        <legend>Matières · la première sélectionnée est principale</legend>
        {!catalog.size && <p>Aucune matière disponible. Vérifiez le catalogue.</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
          {[...new Set([...catalog.keys(), ...ids])].map(id => <button key={id} type="button"
            className="action" aria-pressed={ids.includes(id)}
            onClick={() => setIds(ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id])}>
            {ids.includes(id) && (ids.indexOf(id) + 1) + '. '}{catalog.get(id) ?? '#' + id}
          </button>)}
        </div>
      </fieldset>
      {error && <div role="alert">{error}</div>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" disabled={saving} className="action" onClick={cancel}>Annuler</button>
        <button disabled={saving} className="action primary">Enregistrer</button>
      </div>
    </form>
  </dialog>
}

export default function Create(props) {
  return <TeacherForm {...props} title="Ajouter un enseignant" />
}
