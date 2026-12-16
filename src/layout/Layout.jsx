import { useRef, useState } from 'react'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import Dashboard from './Dashboard'
import './layout.css'

export default function Layout({ user, onProfileChange, logout }) {
  const [compact, setCompact] = useState(false)
  const [dark, setDark] = useState(false)
  const drawer = useRef(null)
  function toggleMenu() {
    if (window.matchMedia('(max-width: 1023px)').matches) drawer.current.showModal()
    else setCompact(!compact)
  }

  return (
    <div className="workspace" data-dark={dark} data-compact={compact}>
      <title>Tableau de bord | TIMORA</title>
      <aside><Sidebar logout={logout} /></aside>
      <dialog ref={drawer} onClick={e => {
        if (e.target === drawer.current) drawer.current.close()
      }}>
        <Sidebar logout={logout} close={() => drawer.current.close()} />
      </dialog>
      <div className="min-w-0">
        <Navbar {...{ user, onProfileChange, logout, toggleMenu, dark }} toggleTheme={() => setDark(!dark)} />
        <Dashboard />
      </div>
    </div>
  )
}
