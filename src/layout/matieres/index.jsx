import { useState } from 'react'
import api from '../../services/apiService'
import ResourceState from '../ResourceState'
import { useResource, message } from '../school'
import Create from './create'
import Edit from './edit'
import SubjectHours from '../SubjectHours'
import { HoursReference } from '../WeeklyHours.jsx'
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { classTables } from './classLevels'

function ClassTables({ rows, query, loading, open, add }) {
  const tables = classTables(rows, query)
  if (!tables.length) return <p>Aucune classe trouvée.</p>
  return <div className="class-tables">
    {tables.map(({ key, label, items }) => {
      const [niveau, serie = ''] = key.split(' ')
      const id = 'level-' + key.replace(' ', '-')
      return <section key={key}>
        <div className="flex flex-wrap items-center gap-2 bg-[var(--soft)] px-3 py-2">
          <h3 id={id} className="font-bold text-[var(--accent)]">{label}</h3>
          <span className="text-sm">{items.length} classe{items.length > 1 && 's'}</span>
          <button className="action ml-auto gap-1" disabled={loading} onClick={() => add({ niveau, serie })}
            aria-label={'Ajouter une classe en ' + label}><Plus size={16} /> Ajouter</button>
        </div>
        <table aria-labelledby={id}>
          <thead><tr><th scope="col">Classe</th><th scope="col">Actions</th></tr></thead>
          <tbody>
            {!items.length && <tr><td colSpan={2}>Aucune classe pour ce niveau.</td></tr>}
            {items.map(item => <tr key={item.id}>
              <th scope="row">{item.libelle}</th>
              <td><div className="flex justify-end gap-1">
                <button className="action" disabled={loading} onClick={() => open(item, false)}
                  title="Modifier" aria-label={'Modifier ' + item.libelle}><Pencil size={17} /></button>
                <button className="action" disabled={loading} onClick={() => open(item, true)}
                  title="Supprimer" aria-label={'Supprimer ' + item.libelle}><Trash2 size={17} /></button>
              </div></td>
            </tr>)}
          </tbody>
        </table>
      </section>
    })}
  </div>
}

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function SubjectTable({ rows, loading, open, changeType }) {
  const [page, setPage] = useState(1)
  const pages = Math.ceil(rows.length / 10)
  const current = Math.min(page, pages)
  const start = (current - 1) * 10
  if (!rows.length) return <p className="p-6 text-center">Aucune matière trouvée.</p>
  return <>
    <table aria-label="Liste des matières">
      <thead><tr><th>Matière</th><th>Type</th><th>Horaires</th><th>Actions</th></tr></thead>
      <tbody>{rows.slice(start, start + 10).map(item => <tr key={item.id}>
        <th scope="row">{item.libelle}</th>
        <td><select aria-label={'Type de matière pour ' + item.libelle}
          value={item.facultative == null ? '' : item.facultative ? 'optional' : 'required'} disabled={loading || item.facultative == null}
          onChange={e => changeType(item, e.target.value === 'optional')}>
          {item.facultative == null && <option value="">Indisponible</option>}
          <option value="required">Obligatoire</option>
          <option value="optional">Facultative</option>
        </select></td>
        <td><SubjectHours subject={item} /></td>
        <td><div className="flex justify-end">
          <button disabled={loading} title="Modifier" aria-label={'Modifier ' + item.libelle}
            onClick={() => open(item, false)}><Pencil /></button>
          <button disabled={loading} title="Supprimer" aria-label={'Supprimer ' + item.libelle}
            onClick={() => open(item, true)}><Trash2 /></button>
        </div></td>
      </tr>)}</tbody>
    </table>
    <div className="subject-pages">
      <span role="status">Affichage de <b>{start + 1}</b> à <b>{Math.min(start + 10, rows.length)}</b> sur <b>{rows.length}</b></span>
      <div className="flex items-center gap-1">
        <button aria-label="Précédent" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft /></button>
        <span>{current} / {pages}</span>
        <button aria-label="Suivant" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight /></button>
      </div>
    </div>
  </>
}

export default function Catalog({ classes, account }) {
  const path = classes ? 'classes/' : 'matieres/'
  const label = classes ? 'classe' : 'matière'
  const list = useResource(path)
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  async function changeType(item, facultative) {
    setLoading(true)
    setNotice('Enregistrement…')
    try {
      const saved = await api.patch(path + item.id + '/', { facultative })
      if (saved.facultative !== facultative) throw new Error('Mettez à jour l’API pour enregistrer ce choix.')
      list.update(list.data.map(row => row.id === item.id ? saved : row))
      setNotice(item.libelle + ' · ' + (facultative ? 'Facultative' : 'Obligatoire') + '. Relancez la génération de la grille.')
    } catch (err) { setNotice(message(err)) }
    finally { setLoading(false) }
  }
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
    } else if (classes && fields.libelles) {
      await api.post(path + 'lot/', fields)
      setNotice(fields.libelles.length + ' classes créées.')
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
  const term = normalize(query.trim())
  const rows = classes ? list.data : list.data?.filter(item =>
    normalize(item.libelle).includes(term))
  return <article className={classes ? undefined : 'subject-list'}>
    {classes ? <>
      <h2>Classes
        <button className="action primary" disabled={loading} onClick={() => setEditor({})}>Ajouter une classe</button>
      </h2>
      <input type="search" aria-label="Rechercher" placeholder="Rechercher une classe, un niveau ou une série"
        value={query} onChange={e => setQuery(e.target.value)} />
    </> : <div className="subject-toolbar">
      <label><Search aria-hidden="true" />
        <input type="search" aria-label="Rechercher une matière" placeholder="Rechercher une matière…"
          value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <HoursReference />
      <button className="action primary gap-2" disabled={loading} onClick={() => setEditor({})}>
        <Plus /> Ajouter une matière
      </button>
    </div>}
    {!classes && <p className="px-4 pb-3">Pour votre établissement, les cours facultatifs sont placés après les cours obligatoires, selon les disponibilités.</p>}
    {!classes && rows?.some(row => row.facultative == null) && <p role="alert" className="plan-warning">Le paramétrage des matières nécessite la mise à jour de l’API.</p>}
    {notice && <p className="p-3" role="status">{notice}</p>}
    <ResourceState resource={list} />
    {rows && (classes ? <ClassTables rows={rows} query={query} loading={loading}
      open={open} add={setEditor} /> :
      <SubjectTable key={term} rows={rows} loading={loading} open={open} changeType={changeType} />)}
    {editor && (editor.id ? <Edit item={editor} {...props} /> : <Create item={editor} {...props} />)}
  </article>
}
