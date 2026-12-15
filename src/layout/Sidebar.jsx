import { LayoutDashboard, Calendar, Globe, School, Users, DoorClosed, BookOpen, SlidersHorizontal, CreditCard, LogOut, X } from 'lucide-react'
import logo from '../assets/Tomora.png'

const links = [
  [LayoutDashboard, 'Tableau de bord', '#dashboard'],
  [Calendar, 'Emploi du temps', '#planning'],
  [Globe, 'Grille des langues'],
  'Configuration',
  [School, 'Classes'], [Users, 'Enseignants'], [DoorClosed, 'Salles'],
  [BookOpen, 'Disciplines'], [SlidersHorizontal, 'Contraintes'],
  'Compte',
  [CreditCard, 'Abonnement'],
]

export default function Sidebar({ logout, close }) {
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
          <a key={label} href={href} onClick={close}>
            <Icon />{label}{href === '#planning' && <b>8</b>}
          </a>
        ) : <button key={label} disabled><Icon />{label}<small>Bientôt</small></button>
      })}
      <button onClick={() => logout()}><LogOut />Déconnexion</button>
    </nav>
  )
}
