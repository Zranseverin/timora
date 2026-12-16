import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

function normalize(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

export default function SchoolPicker({ type, schools, selected, onSelect }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const list = useRef(null)
  const input = useRef(null)
  const entries = useMemo(() => (schools ?? [])
    .map(item => ({ ...item, search: normalize(item.nom) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr')), [schools])
  const term = normalize(query)
  const matches = term ? entries.filter(item => item.search.includes(term)) : entries
  const hint = !type ? 'Choisir d’abord un type' : schools === null ? 'Liste indisponible'
    : !schools ? 'Chargement…' : !schools.length ? 'Aucun établissement disponible' : 'Rechercher un établissement'

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active, query])

  function choose(item) {
    onSelect(String(item.ecole_name_id))
    setQuery('')
    setOpen(false)
  }

  function expand() {
    if (open) return
    setActive(selected ? entries.findIndex(item => item.ecole_name_id === selected.ecole_name_id) : 0)
    setOpen(true)
  }

  function handleKey(event) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (matches[active]) choose(matches[active])
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      if (!open) return expand()
      const next = active + (event.key === 'ArrowDown' ? 1 : -1)
      setActive(Math.max(0, Math.min(matches.length - 1, next)))
    }
  }

  return (
    <div className="min-w-0">
      <label htmlFor="school" className="font-medium">Établissement <span aria-hidden="true" className="text-red-600">*</span></label>
      <div className="school-control mt-2 overflow-hidden rounded-md border border-slate-300 bg-[#eaf2ff] focus-within:outline-2 focus-within:outline-indigo-700 has-disabled:bg-slate-100">
        <input ref={input} id="school" role="combobox" aria-expanded={open} aria-controls="school-list" aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? 'school-' + active : undefined}
          autoComplete="off" required disabled={!schools?.length} placeholder={hint}
          value={selected?.nom ?? query} onFocus={expand} onClick={expand} onBlur={() => setOpen(false)}
          onKeyDown={handleKey} onChange={event => {
            onSelect('')
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          className="h-full min-w-0 truncate bg-transparent pl-3 text-base text-slate-950 outline-none" />
        <button type="button" tabIndex={-1} disabled={!schools?.length}
          aria-label={open ? 'Fermer la liste des établissements' : 'Ouvrir la liste des établissements'}
          aria-expanded={open} aria-controls="school-list"
          className="cursor-pointer text-indigo-800 disabled:cursor-default disabled:text-slate-400"
          onMouseDown={event => event.preventDefault()}
          onClick={() => {
            input.current.focus()
            if (open) setOpen(false)
            else expand()
          }}>
          <ChevronDown aria-hidden="true" className={`size-5 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <ul ref={list} id="school-list" role="listbox" aria-label="Établissements" hidden={!open}
        style={{ maxHeight: 'min(15rem, 35dvh)' }}
        className="mt-1 w-full overflow-x-hidden overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white shadow-md">
        {open && matches.map((item, index) => (
          <li key={item.ecole_name_id} id={'school-' + index} role="option"
            aria-selected={item.ecole_name_id === selected?.ecole_name_id}
            onMouseDown={event => event.preventDefault()} onClick={() => choose(item)}
            className={`min-h-11 cursor-pointer px-3 py-3 whitespace-normal wrap-anywhere hover:bg-indigo-50 aria-selected:font-semibold ${active === index ? 'bg-indigo-100' : ''}`}>
            {item.nom}
          </li>
        ))}
      </ul>
      {open && !matches.length && <p role="status" className="mt-2 text-slate-600">Aucun établissement trouvé.</p>}
      {!open && selected && <p className="mt-1 text-xs wrap-anywhere text-slate-600">{selected.nom}</p>}
    </div>
  )
}
