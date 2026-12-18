import { ContactRound, LayoutDashboard, Calendar, Globe, School, Users, DoorClosed, BookOpen, SlidersHorizontal, CreditCard, LogOut, UserRound, X } from 'lucide-react'
import { Settings, ChevronDown, Clock } from 'lucide-react'
import logo from '../assets/Tomora.png'

const links = [
  [LayoutDashboard, 'Tableau de bord', '#dashboard'],
  [Calendar, 'Emploi du temps', '/emploi-du-temps'],
  [Globe, 'Grille des langues'],
  'Configuration',
  [School, 'Classes', '/emploi-du-temps#classes'], [Users, 'Enseignants', '/enseignants'], [DoorClosed, 'Salles'],
  [BookOpen, 'Matières', '/emploi-du-temps#matieres'], [SlidersHorizontal, 'Contraintes'],
  'Compte',
  [UserRound, 'Mon profil', '/profil'],
  [CreditCard, 'Abonnement'],
]

export default function Sidebar({ logout, close, path }) {
  const current = path === '/dashboard' ? '#dashboard' : path
  return (
    <nav aria-label="Navigation principale">
      <div className="brand">
        <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
          <img src={logo} alt="" className="absolute -top-[40px] -left-[42px] w-[148px] max-w-none" />
          <span className="absolute inset-x-0 bottom-0 h-[10px] bg-white" />
        </div>
        TIMORA
        {close && <button className="ml-auto p-3" aria-label="Fermer" onClick={close}><X /></button>}
      </div>
      {links.map(item => {
        if (typeof item === 'string') return <h2 key={item}>{item}</h2>
        const [Icon, label, href] = item
        return href ? (
          <a key={label} href={current !== '#dashboard' && href.startsWith('#') ? '/dashboard' + href : href}
            aria-current={href === current ? 'page' : undefined} onClick={close}>
            <Icon />{label}
          </a>
        ) : <button key={label} disabled><Icon />{label}<small>Bientôt</small></button>
      })}
      <details className="settings-menu" open={path === '/utilisateurs' || path === '/emploi-du-temps'}>
        <summary><Settings />Paramétrages<ChevronDown className="ml-auto" /></summary>
        <a href={path === '/profil' ? '#etablissement' : '/profil#etablissement'} onClick={close}>
          <School />Profil de l’établissement
        </a>
        <a href="/utilisateurs" aria-current={path === '/utilisateurs' ? 'page' : undefined} onClick={close}>
          <ContactRound />Utilisateurs
        </a>
        <a href="/emploi-du-temps#parametres" onClick={close}>
          <SlidersHorizontal />Configuration
        </a>
        <a href="/emploi-du-temps#horaires" onClick={close}>
          <Clock />Horaires
        </a>
        <a href="/emploi-du-temps#grille" onClick={close}>
          <Calendar />Emploi du temps
        </a>
      </details>
      <button onClick={() => logout()}><LogOut />Déconnexion</button>
    </nav>
  )
}
