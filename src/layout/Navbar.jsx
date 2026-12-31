import { useState } from 'react'
import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Sun, UserRound } from 'lucide-react'

import Avatar from './Avatar'

import SchoolLogo from './SchoolLogo'

const sections = {
  dashboard: 'Tableau de bord',
  planning: 'Emploi du temps et placement',
  quality: 'Qualité de la génération',
  days: 'Séances par jour',
  config: 'Configuration de l’école',
}

export default function Navbar({ user, title, isDashboard, logout, toggleMenu, dark, toggleTheme }) {
  const [query, setQuery] = useState('')
  const name = user.name_compet || user.email
  const role = user.role?.libelle || user.role_detail?.libelle || user.role?.code
  const school = user.etablissement?.nom || user.etablissement?.ecole_name?.libelle
  const results = Object.entries(sections).filter(([, title]) =>
    title.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <header className="topbar">
      <button className="square" aria-label="Menu" onClick={toggleMenu}><Menu /></button>
      <div className="hidden min-w-0 truncate md:block" title={school}>{school || 'Mon établissement'} / <strong>{title}</strong></div>
      <div className="relative">
        <button className="square" aria-label="Rechercher" popoverTarget="search"><Search /></button>
        <div popover="auto" id="search">
          <input autoFocus type="search" placeholder="Rechercher une rubrique" aria-label="Rechercher une rubrique"
            className="mb-2 w-full rounded-lg border p-3" value={query} onChange={e => setQuery(e.target.value)} />
          {results.map(([id, title]) => <a key={id} href={id === 'planning' ? '/emploi-du-temps' : id === 'config' ? '/emploi-du-temps#parametres' : (!isDashboard ? '/dashboard#' : '#') + id}
            onClick={e => e.currentTarget.parentElement.hidePopover()}>{title}</a>)}
          {!results.length && <p>Aucun résultat</p>}
        </div>
      </div>
      {isDashboard && <span className="sample ml-auto hidden xl:block">Données fictives</span>}
      <span className={`ml-auto flex shrink-0 items-center gap-2 empty:hidden sm:min-h-12 sm:rounded-xl sm:border sm:px-3 ${!isDashboard ? '' : 'xl:ml-0'}`}>
        <SchoolLogo logo={user.etablissement?.logo} name={school} />
        <span className="hidden sm:inline">2026-2027</span>
      </span>
      <button className="square ml-auto sm:ml-0" aria-label="Mode sombre" aria-pressed={dark} onClick={toggleTheme}>
        {dark ? <Sun /> : <Moon />}
      </button>
      <button className="square relative" aria-label="Notifications" popoverTarget="alerts"><Bell /><b>2</b></button>
      <div popover="auto" id="alerts">
        <strong>Notifications · Démonstration</strong>
        <p>8 séances à placer manuellement</p><p>2 enseignants sans disponibilités</p>
      </div>
      <div className="profile-trigger flex items-center">
        <a href="/profil" aria-label="Mon profil" className="hidden min-w-0 items-center gap-2 min-[380px]:flex">
          <Avatar user={user} />
          <span className="hidden min-w-0 truncate font-semibold lg:block">{name}<small className="block truncate font-normal">{role}</small></span>
        </a>
        <button className="grid size-11 shrink-0 place-items-center" aria-label="Menu du compte" popoverTarget="profile">
          <span className="min-[380px]:hidden"><Avatar user={user} /></span>
          <ChevronDown className="max-[380px]:hidden" aria-hidden="true" />
        </button>
      </div>
      <div popover="auto" id="profile">
        <div className="flex items-center gap-3">
          <Avatar user={user} />
          <div className="min-w-0">
            <strong>{name}</strong>
            <div className="text-sm">{role}</div>
          </div>
        </div>
        <div className="profile-details">
          <div>{user.email}</div>
          <div>{school}</div>
        </div>
        <a href="/profil"><UserRound aria-hidden="true" />Voir mon profil</a>
        <button onClick={() => logout()}><LogOut aria-hidden="true" />Se déconnecter</button>
      </div>
    </header>
  )
}
