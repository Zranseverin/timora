import { useRef, useState } from 'react'
import { useEffect } from 'react'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import Profile from './Profile'
import Planner from './Planner'
import UserList from './UserList'
import Teachers from './enseignants'
import Dashboard from './Dashboard'
import { Menu } from 'lucide-react'
import './layout.css'

function WorkspaceSkeleton({ isProfile, isUsers }) {
  return (
    <main aria-busy="true" aria-label={isUsers ? 'Chargement des utilisateurs' : isProfile ? 'Chargement du profil' : 'Chargement du tableau de bord'}>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="skeleton h-8 w-64 max-w-full" />
        <div className="skeleton mt-3 mb-6 h-4 w-2/3" />
        {isProfile ? (
          <div className="skeleton h-44" />
        ) : (
          <div className="stats">
            {[1, 2, 3, 4].map(i => (
              <article key={i}>
                <div className="skeleton hidden size-11 shrink-0 sm:block" />
                <div className="flex-1">
                  <div className="skeleton h-6 w-1/2" />
                  <div className="skeleton mt-3 h-3" />
                </div>
              </article>
            ))}
          </div>
        )}
        <div className={isProfile ? 'mt-5 grid gap-4 md:grid-cols-2' : 'charts'}>
          {(isProfile ? [1, 2] : [1, 2, 3]).map(i => (
            <article key={i}>
              <div className="skeleton mb-6 h-5 w-2/3" />
              <div className="skeleton h-48" />
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}

export default function Layout({ user, onProfileChange, logout }) {
  const path = window.location.pathname.replace(/\/$/, '')
  const isProfile = path === '/profil'
  const teachersOnly = path === '/enseignants'
  const isUsers = path === '/utilisateurs' || teachersOnly
  const planning = path === '/emploi-du-temps'
  const title = planning ? 'Emploi du temps' : teachersOnly ? 'Enseignants' : isUsers ? 'Utilisateurs' : isProfile ? 'Mon profil' : 'Tableau de bord'
  const [compact, setCompact] = useState(false)
  const [dark, setDark] = useState(false)
  const drawer = useRef(null)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeDrawer = () => {
      if (desktop.matches) drawer.current?.close()
    }
    desktop.addEventListener('change', closeDrawer)
    return () => desktop.removeEventListener('change', closeDrawer)
  }, [])
  const ready = Boolean(user)
  useEffect(() => {
    if (ready && window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
    }
  }, [ready])
  function toggleMenu() {
    if (window.matchMedia('(max-width: 1023px)').matches) drawer.current.showModal()
    else setCompact(!compact)
  }

  return (
    <div className="workspace" data-dark={dark} data-compact={compact}>
      <title>{title + ' | TIMORA'}</title>
      <aside><Sidebar path={path} logout={logout} /></aside>
      <dialog ref={drawer} onClick={e => {
        if (e.target === drawer.current) drawer.current.close()
      }}>
        <Sidebar path={path} logout={logout} close={() => drawer.current.close()} />
      </dialog>
      <div className="min-w-0">
        {user ? (
          <>
            <Navbar {...{ user, title, isDashboard: !isUsers && !isProfile && !planning, logout, toggleMenu, dark }} toggleTheme={() => setDark(!dark)} />
            {planning ? <Planner account={user} /> : teachersOnly ? <Teachers account={user} /> : isUsers ? <UserList account={user} /> : isProfile ? <Profile user={user} onProfileChange={onProfileChange} /> : <Dashboard />}
          </>
        ) : (
          <>
            <header className="topbar">
              <button className="square" aria-label="Menu" onClick={toggleMenu}><Menu /></button>
              <strong>{title}</strong>
              <div className="skeleton ml-auto hidden h-5 w-36 sm:block" />
              <div className="skeleton ml-auto size-10 sm:ml-0" />
            </header>
            <WorkspaceSkeleton isProfile={isProfile} isUsers={isUsers} />
          </>
        )}
      </div>
    </div>
  )
}
