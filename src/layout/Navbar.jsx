import { useState } from 'react'
import { Bell, Menu, Moon, Search, Sun } from 'lucide-react'

const sections = {
  dashboard: 'Tableau de bord',
  planning: 'Emploi du temps et placement',
  quality: 'Qualité de la génération',
  days: 'Séances par jour',
  config: 'Configuration de l’école',
}

export default function Navbar({ user, logout, toggleMenu, dark, toggleTheme }) {
  const [query, setQuery] = useState('')
  const name = user.name_compet || user.email
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('')
  const role = user.role?.libelle
  const school = user.etablissement?.nom || 'Mon établissement'
  const results = Object.entries(sections).filter(([, title]) =>
    title.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <header className="topbar">
      <button className="square" aria-label="Menu" onClick={toggleMenu}><Menu /></button>
      <div className="hidden min-w-0 truncate md:block" title={school}>{school} / <strong>Tableau de bord</strong></div>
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
      <button className="flex min-w-11 items-center gap-2 text-left lg:min-w-13" aria-label="Mon profil" popoverTarget="profile">
        <span className="avatar">{initials}</span>
        <span className="hidden min-w-0 truncate lg:block">{name}<small className="block truncate">{role}</small></span>
      </button>
      <div popover="auto" id="profile">
        <strong>{name}</strong><p>{user.email}</p><p>{role}</p><p>{school}</p>
        <button className="action" onClick={() => logout()}>Se déconnecter</button>
      </div>
    </header>
  )
}
