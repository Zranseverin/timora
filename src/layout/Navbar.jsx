import { useRef, useState } from 'react'
import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Sun, UserRound, X } from 'lucide-react'

import ProfileForm from './ProfileForm'

const sections = {
  dashboard: 'Tableau de bord',
  planning: 'Emploi du temps et placement',
  quality: 'Qualité de la génération',
  days: 'Séances par jour',
  config: 'Configuration de l’école',
}

function profilePhoto(user) {
  const value = user.photo_url || user.photo || user.avatar_url || user.avatar
  if (typeof value !== 'string' || !value.trim()) return null
  if (value.startsWith('/9j/')) return 'data:image/jpeg;base64,' + value
  try {
    const url = new URL(value, new URL(import.meta.env.VITE_API_URL, window.location.origin).origin)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

export default function Navbar({ user, onProfileChange, logout, toggleMenu, dark, toggleTheme }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const profile = useRef(null)
  const trigger = useRef(null)
  const [query, setQuery] = useState('')
  const [failedPhoto, setFailedPhoto] = useState(null)
  const name = user.name_compet || user.email
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('')
  const photo = profilePhoto(user)
  const avatar = (
    <span className="avatar overflow-hidden" aria-hidden="true">
      {photo && photo !== failedPhoto ? (
        <img src={photo} alt="" referrerPolicy="no-referrer" className="size-11 object-cover"
          onError={() => setFailedPhoto(photo)} />
      ) : initials}
    </span>
  )
  const role = user.role?.libelle || user.role_detail?.libelle || user.role?.code
  const school = user.etablissement?.nom || user.etablissement?.ecole_name?.libelle
  const details = [
    ['Adresse email', user.email],
    ['Téléphone', user.tel],
    ['Établissement', school],
    ['Commune', user.etablissement?.commune?.libelle],
    ['Région', user.etablissement?.region?.libelle],
  ]
  const results = Object.entries(sections).filter(([, title]) =>
    title.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <header className="topbar">
      <button className="square" aria-label="Menu" onClick={toggleMenu}><Menu /></button>
      <div className="hidden min-w-0 truncate md:block" title={school}>{school || 'Mon établissement'} / <strong>Tableau de bord</strong></div>
      <div className="relative">
        <button className="square" aria-label="Rechercher" popoverTarget="search"><Search /></button>
        <div popover="auto" id="search">
          <input autoFocus type="search" placeholder="Rechercher une rubrique" aria-label="Rechercher une rubrique"
            className="mb-2 w-full rounded-lg border p-3" value={query} onChange={e => setQuery(e.target.value)} />
          {results.map(([id, title]) => <a key={id} href={'#' + id}
            onClick={e => e.currentTarget.parentElement.hidePopover()}>{title}</a>)}
          {!results.length && <p>Aucun résultat</p>}
        </div>
      </div>
      <span className="sample ml-auto hidden xl:block">Données fictives</span>
      <span className="ml-auto hidden shrink-0 rounded-xl border px-3 py-3 sm:block xl:ml-0">2026-2027</span>
      <button className="square ml-auto sm:ml-0" aria-label="Mode sombre" aria-pressed={dark} onClick={toggleTheme}>
        {dark ? <Sun /> : <Moon />}
      </button>
      <button className="square relative" aria-label="Notifications" popoverTarget="alerts"><Bell /><b>2</b></button>
      <div popover="auto" id="alerts">
        <strong>Notifications · Démonstration</strong>
        <p>8 séances à placer manuellement</p><p>2 enseignants sans disponibilités</p>
      </div>
      <button ref={trigger} className="profile-trigger flex items-center gap-2 text-left" aria-label="Mon profil" popoverTarget="profile">
        {avatar}
        <span className="hidden min-w-0 truncate font-semibold lg:block">{name}<small className="block truncate font-normal">{role}</small></span>
        <ChevronDown aria-hidden="true" />
      </button>
      <div popover="auto" id="profile">
        <div className="flex items-center gap-3">
          {avatar}
          <div className="min-w-0">
            <strong>{name}</strong>
            <div className="text-sm">{role}</div>
          </div>
        </div>
        <div className="profile-details">
          <div>{user.email}</div>
          <div>{school}</div>
        </div>
        <button aria-haspopup="dialog" onClick={event => {
          event.currentTarget.closest('[popover]').hidePopover()
          profile.current.showModal()
        }}><UserRound aria-hidden="true" />Voir mon profil</button>
        <button onClick={() => logout()}><LogOut aria-hidden="true" />Se déconnecter</button>
      </div>
      <dialog className="account-profile" ref={profile} aria-labelledby="profile-title"
        onCancel={event => { if (saving) event.preventDefault() }}
        onClose={() => {
          setEditing(false)
          setSaved(false)
          trigger.current?.focus()
        }}>
        <div className="flex items-center justify-between">
          <h2 id="profile-title" className="text-xl font-semibold">{editing ? 'Modifier mon profil' : 'Mon profil'}</h2>
          <button disabled={saving} className="square" aria-label="Fermer le profil" onClick={() => profile.current.close()}><X /></button>
        </div>
        <div className="my-5 flex items-center gap-4 rounded-2xl bg-(--soft) p-4">
          {avatar}
          <div className="min-w-0">
            <strong className="block text-lg">{name}</strong>
            <span className="text-sm text-(--muted)">{role}</span>
          </div>
        </div>
        {editing ? (
          <ProfileForm user={user} saving={saving} setSaving={setSaving} cancel={() => setEditing(false)}
            onSave={updated => {
              onProfileChange(updated)
              setSaved(true)
              setEditing(false)
            }} />
        ) : <div>
        {saved && <p role="status" className="text-(--accent)">Profil mis à jour.</p>}
        <dl className="divide-y divide-(--line)">
          {details.map(([label, value]) => (
            <div key={label} className="py-3">
              <dt className="text-sm text-(--muted)">{label}</dt>
              <dd className="font-semibold">{value || 'Non renseigné'}</dd>
            </div>
          ))}
        </dl>
        <button className="action primary mt-3 w-full" onClick={() => {
          setSaved(false)
          setEditing(true)
        }}>Modifier mon profil</button>
        </div>}
      </dialog>
    </header>
  )
}
