import { useState } from 'react'
import { CloudUpload, FolderOpen } from 'lucide-react'
import api from '../services/apiService'

export default function ProfileForm({ user, saving, setSaving, cancel, onSave }) {
  const [email, setEmail] = useState(user.email)
  const [error, setError] = useState('')
  const [photoName, setPhotoName] = useState('')
  const changingEmail = email.trim() !== user.email

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const photo = data.get('photo')
    if (photo.size > 5 * 1024 * 1024) {
      setError('La photo dépasse 5 Mio.')
      return
    }
    if (!photo.name) data.delete('photo')
    for (const key of ['name_compet', 'tel', 'email']) {
      const value = data.get(key).trim()
      if (value === (user[key] ?? '')) data.delete(key)
      else data.set(key, value)
    }
    if (!data.has('email')) data.delete('current_password')
    if (!data.keys().next().value) {
      cancel()
      return
    }
    setSaving(true)
    setError('')
    try {
      const body = data.has('photo') ? data : Object.fromEntries(data)
      const updated = await api.patch('auth/me/', body, { signal: AbortSignal.timeout(30000) })
      if (!updated?.email || updated.id !== user.id) {
        setError('Réponse inattendue du serveur. Rechargez votre profil pour vérifier les modifications.')
        return
      }
      onSave(updated)
    } catch (err) {
      const details = [400, 409].includes(err.status) && typeof err.data === 'object' &&
        Object.values(err.data || {}).flat().filter(item => typeof item === 'string').join(' ')
      setError(err.status === 401 ? 'Session expirée. Reconnectez-vous.' :
        details || (err.status ? `Modification refusée par le serveur (HTTP ${err.status}).` :
          'Modification non confirmée. Vérifiez votre connexion et votre profil.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} onChange={() => setError('')}>
      <fieldset disabled={saving} className="grid min-w-0 gap-4 [&_input]:mt-1 [&_input]:block [&_input]:min-h-11 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-(--line) [&_input]:bg-(--bg) [&_input]:p-2">
        <label>Nom complet
          <input name="name_compet" autoComplete="name" defaultValue={user.name_compet} required pattern=".*\S.*" maxLength={150} />
        </label>
        <label>Téléphone
          <input type="tel" name="tel" autoComplete="tel" defaultValue={user.tel ?? ''} maxLength={35} />
        </label>
        <label>Email de connexion
          <input type="email" name="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required maxLength={190} />
        </label>
        {changingEmail && <label>Mot de passe actuel pour changer d’email
          <input type="password" name="current_password" autoComplete="current-password" required />
        </label>}
        <label className="min-w-0">Ma photo de profil
          <span className="photo-drop">
            <input type="file" name="photo" accept="image/jpeg,image/png,image/webp"
              onChange={event => setPhotoName(event.target.files[0]?.name ?? '')} />
            <CloudUpload aria-hidden="true" />
            <strong>{photoName || 'Glissez votre image ici'}</strong>
            {photoName ? 'Image sélectionnée' : 'ou choisissez un fichier sur votre appareil'}
            <span className="photo-browse">
              <FolderOpen aria-hidden="true" size={21} />
              {photoName ? 'Changer de fichier' : 'Parcourir les fichiers'}
            </span>
            <small>PNG, JPG ou WebP · 5 Mio et 20 mégapixels max.</small>
          </span>
        </label>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="action" onClick={cancel}>Annuler</button>
          <button type="submit" className="action primary">{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
      </fieldset>
    </form>
  )
}
