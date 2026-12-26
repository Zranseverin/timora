import { useState } from 'react'
import api from '../../services/apiService'
import ResourceState from '../ResourceState'
import { useResource, message } from '../school'
import Create from './create'
import Edit from './edit'
import SubjectHours from '../SubjectHours'
import { HoursReference } from '../WeeklyHours.jsx'

export default function Catalog({ classes, account }) {
  const path = classes ? 'classes/' : 'matieres/'
  const label = classes ? 'classe' : 'matière'
  const list = useResource(path)
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  async function open(item, remove) {
    setLoading(true)
    try {
      const record = await api.get(path + item.id + '/')
      setEditor({ ...record, remove })
    } catch (err) { setNotice(message(err)) }
    finally { setLoading(false) }
  }

  async function save(fields) {
    const url = path + (editor.id ? editor.id + '/' : '')
    if (editor.remove) {
      await api.delete(url)
      setNotice('Suppression effectuée.')
    } else {
      if (classes) {
        if (!account.etablissement?.id) throw new Error('Établissement manquant.')
        fields.etablissement_id = account.etablissement.id
      }
      if (editor.id) await api.patch(url, fields)
      else await api.post(url, fields)
      setNotice('Enregistrement effectué.')
    }
    setQuery('')
    setEditor(null)
    list.retry()
  }
  const props = { classes, label, save, cancel: () => setEditor(null) }
  const rows = list.data?.filter(item => [item.libelle, item.code ?? item.niveau].join(' ')
    .toLowerCase().includes(query.trim().toLowerCase()))
  return <article>
    <h2>{classes ? 'Classes' : 'Matières'}
      <button className="action primary" disabled={loading} onClick={() => setEditor({})}>Ajouter une {label}</button>
    </h2>
    {!classes && <HoursReference />}
    <input type="search" aria-label="Rechercher" placeholder="Rechercher" value={query} onChange={e => setQuery(e.target.value)} />
    <p role="status">{notice}</p>
    <ResourceState resource={list} />
    {rows?.length === 0 && <p>Aucune {label} trouvée.</p>}
    <ul>{rows?.map(item => <li key={item.id} className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] py-3">
      <b className="mr-auto [overflow-wrap:anywhere]">{item.libelle} · {item.code ?? item.niveau}</b>
      <button className="action" disabled={loading} onClick={() => open(item, false)}>Modifier</button>
      <button className="action" disabled={loading} onClick={() => open(item, true)}>Supprimer</button>
      {!classes && <SubjectHours subject={item} />}
    </li>)}</ul>
    {editor && (editor.id ? <Edit item={editor} {...props} /> : <Create {...props} />)}
  </article>
}
