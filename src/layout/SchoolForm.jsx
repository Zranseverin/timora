import { useEffect, useState } from 'react'
import api from '../services/apiService'

const areas = [
  ['region', 'Région', 'regions'],
  ['departement', 'Département', 'departements', 'region'],
  ['sous_prefecture', 'Sous-préfecture', 'sous-prefectures', 'departement'],
  ['commune', 'Commune', 'communes', 'sous_prefecture'],
  ['ville', 'Ville', 'villes', 'region'],
]

function initialLocation(school, lists) {
  const ids = Object.fromEntries(areas.map(([key]) => [key, school[key]?.id ?? null]))
  for (const [key, , , parent] of [...areas].reverse()) {
    if (parent && ids[key]) {
      ids[parent] ??= lists[key].find(item => item.id === ids[key])?.[parent] ?? null
    }
  }
  return ids
}

function readLogo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export default function SchoolForm({ school, onSave, cancel, saving, setSaving }) {
  const [lists, setLists] = useState(null)
  const [changes, setChanges] = useState({})
  const [error, setError] = useState('')
  const [removeLogo, setRemoveLogo] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all(areas.map(async ([key, , path]) => {
      const items = await api.get(path + '/', { signal, auth: false })
      if (!Array.isArray(items)) throw new Error()
      return [key, items]
    })).then(entries => {
      if (!signal.aborted) setLists(Object.fromEntries(entries))
    }).catch(() => {
      if (!signal.aborted) setLists(false)
    })
    return () => controller.abort()
  }, [])

  const initial = lists && initialLocation(school, lists)
  const location = { ...initial, ...changes }
  function selectArea(key, value) {
    const next = { ...changes, [key]: value ? Number(value) : null }
    const reset = new Set([key])
    for (const [child, , , parent] of areas) {
      if (reset.has(parent)) {
        next[child] = null
        reset.add(child)
      }
    }
    setChanges(next)
  }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const form = new FormData(event.currentTarget)
    const logo = form.get('logo')
    if (logo?.size > 5 * 1024 * 1024) return setError('Le logo dépasse 5 Mio.')
    const body = {}
    for (const key of ['email', 'telephone']) {
      const value = form.get(key).trim()
      if (value !== (school[key] ?? '')) body[key] = value || null
    }
    for (const [key, value] of Object.entries(changes)) {
      if (value !== initial[key]) body[key] = value
    }
    // Le profil résumé peut omettre ces rattachements, même s’ils existent en base.
    if ('region' in body) body.departement = location.departement
    if ('departement' in body) body.sous_prefecture = location.sous_prefecture
    if (removeLogo) body.logo = null
    if (!logo?.name && !Object.keys(body).length) return cancel()
    setSaving(true)
    setError('')
    try {
      if (logo?.name) body.logo = await readLogo(logo)
      const result = await api.patch('auth/me/etablissement/', body, { signal: AbortSignal.timeout(30000) })
      if (!result?.id || result.id !== school.id) throw new Error()
      const updated = { ...school, email: result.email, telephone: result.telephone, logo: result.logo }
      for (const [key] of areas) {
        if (lists) updated[key] = lists[key].find(item => item.id === result[key]) ?? null
      }
      onSave(updated)
    } catch (err) {
      const details = [400, 403, 409].includes(err.status) &&
        Object.values(err.data || {}).flat().filter(value => typeof value === 'string').join(' ')
      setError(details || (err.status === 401 ? 'Session expirée. Reconnectez-vous.' :
        err.status === 404 ? 'Établissement ou service de modification introuvable.' :
          'Enregistrement non confirmé. Rechargez la fiche pour vérifier les modifications.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} onChange={() => setError('')}>
      <fieldset disabled={saving} className="school-fields grid min-w-0 gap-4">
        <label>Téléphone de l’établissement
          <input type="tel" name="telephone" defaultValue={school.telephone ?? ''} maxLength={35} />
        </label>
        <label>Email de l’établissement
          <input type="email" name="email" defaultValue={school.email ?? ''} maxLength={190} />
        </label>
        {lists ? areas.map(([key, label, , parent]) => (
          <label key={key}>{label}
            <select value={location[key] ?? ''} disabled={!!parent && !location[parent]}
              onChange={event => selectArea(key, event.target.value)}>
              <option value="">Non renseigné</option>
              {lists[key].filter(item => !parent || item[parent] === location[parent])
                .map(item => <option key={item.id} value={item.id}>{item.libelle}</option>)}
            </select>
          </label>
        )) : <p role="status">{lists === null ? 'Chargement des localités…' : 'Localisation indisponible. Elle restera inchangée.'}</p>}
        <label className="min-w-0">Logo de l’établissement
          <input type="file" name="logo" disabled={removeLogo} accept="image/jpeg,image/png,image/webp" />
          <small>JPEG, PNG ou WebP · 5 Mio et 20 mégapixels maximum</small>
        </label>
        <label><input type="checkbox" checked={removeLogo} onChange={e => setRemoveLogo(e.target.checked)} /> Supprimer le logo actuel</label>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="action" onClick={cancel}>Annuler</button>
          <button type="submit" className="action primary">{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
      </fieldset>
    </form>
  )
}
