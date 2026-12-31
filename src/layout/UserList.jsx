import { useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Trash2, UserRoundSearch } from 'lucide-react'
import Avatar from './Avatar'
import SubjectAssignment from './SubjectAssignment'
import './users.css'

import { users } from './demoUsers'

const roles = [...new Set(users.map(user => user.role))].sort()
const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')


export default function UserList({ catalog, teachers, onDelete, onCreate, onEdit, onView, notice, children }) {
  const teachersOnly = Boolean(teachers)
  const list = teachers ?? users
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [teacherStatus, setTeacherStatus] = useState('')
  const [page, setPage] = useState(1)
  const query = normalize(search.trim())
  const results = list.filter(user =>
    (!teacherStatus || user.teacherStatus === teacherStatus) &&
    (!role || user.role === role) && (!status || user.status === status) &&
    normalize(user.name + ' ' + user.email).includes(query))

  const pages = Math.ceil(results.length / 10)
  const current = Math.min(page, pages || 1)
  const start = (current - 1) * 10
  const visible = teachersOnly ? results.slice(start, start + 10) : results
  return (
    <main className={teachersOnly ? 'directory teachers' : 'directory'}>
      <div className={teachersOnly ? "mb-3 md:sr-only" : "mb-5 flex flex-wrap items-center gap-3"}>
        <h1>{teachersOnly ? 'Enseignants' : 'Utilisateurs'}</h1>
        {!teachersOnly && <span className="sample">Données fictives</span>}
      </div>
      <article>
        {teachersOnly && notice && <p className="px-4 pt-3" role="status">{notice}</p>}
        <div className="directory-tools" onChangeCapture={() => setPage(1)}>
          <label>
            <Search aria-hidden="true" />
            <input type="search" aria-label="Rechercher par nom ou e-mail" placeholder={teachersOnly ? "Rechercher un enseignant…" : "Nom ou e-mail"}
              value={search} onChange={event => setSearch(event.target.value)} />
          </label>
          {!teachersOnly && <select aria-label="Rôle" value={role} onChange={event => {
            setRole(event.target.value)
            if (event.target.value !== 'Enseignant') setTeacherStatus('')
          }}>
            <option value="">Tous les rôles</option>
            {roles.map(item => <option key={item}>{item}</option>)}
          </select>}
          <select aria-label="Statut enseignant" value={teacherStatus}
            disabled={Boolean(role && role !== 'Enseignant')}
            onChange={event => setTeacherStatus(event.target.value)}>
            <option value="">Statut enseignant</option>
            <option>Titulaire</option>
            <option>Vacataire</option>
          </select>
          <select aria-label="Statut du compte" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">Tous les comptes</option>
            <option>Actif</option>
            <option>Inactif</option>
          </select>
          {teachersOnly && <button className="teacher-add" onClick={onCreate}><Plus /> Ajouter un enseignant</button>}
        </div>
        {(!teachersOnly || search || status || teacherStatus) && <div className="my-3 flex flex-wrap items-center justify-between gap-2">
          <p role="status">{results.length} sur {list.length} {teachersOnly ? 'enseignants' : 'utilisateurs'}</p>
          {(search || role || status || teacherStatus) && (
            <button className="min-h-11 font-semibold text-[var(--accent)]" onClick={() => {
              setPage(1)
              setSearch('')
              setRole('')
              setTeacherStatus('')
              setStatus('')
            }}>Réinitialiser</button>
          )}
        </div>}
        {results.length ? (
          <table aria-label={teachersOnly ? 'Liste des enseignants' : 'Liste des utilisateurs'}>
            <thead><tr>
              <th>{teachersOnly ? 'Enseignant' : 'Utilisateur'}</th>
              {teachersOnly && <th>E-mail</th>}
              <th>{teachersOnly ? 'Matières' : 'Rôle'}</th>
              {teachersOnly && <th>Cycle</th>}
              <th>Statut enseignant</th><th>Compte</th>
              {teachersOnly && <th><span className="sr-only">Actions</span></th>}
            </tr></thead>
            <tbody>
              {visible.map(user => (
                <tr key={user.id ?? user.email}>
                  <th scope="row">
                    <div className="flex items-center gap-3">
                      <Avatar user={{ name_compet: user.name }} />
                      <div className="min-w-0">{user.name}{!teachersOnly && <small className="block">{user.email}</small>}
                      </div>
                    </div>
                  </th>
                  {teachersOnly && <td className="teacher-email">{user.email || '—'}</td>}
                  <td>{!teachersOnly && user.role}
                    {teachersOnly && <SubjectAssignment teacher={user} catalog={catalog} onEdit={onEdit} />}
                  </td>
                  {teachersOnly && <td className="teacher-cycle">
                    {user.cycle === 'college' ? 'Collège' : user.cycle === 'lycee' ? 'Lycée' : '—'}
                  </td>}
                  <td className="teacher-status">{user.teacherStatus || '—'}</td>
                  <td><span className="account-status" data-active={user.status === 'Actif'}>{user.status}</span></td>
                  {teachersOnly && <td className="teacher-actions">
                    <div>
                      <button title="Voir la fiche" aria-label={'Voir la fiche de ' + user.name}
                        aria-haspopup="dialog" onClick={() => onView(user)}><Eye /></button>
                      <button title="Modifier" aria-label={'Modifier ' + user.name}
                        aria-haspopup="dialog" onClick={() => onEdit(user)}><Pencil /></button>
                      <button title="Supprimer" aria-label={'Supprimer ' + user.name}
                        onClick={() => onDelete(user)}><Trash2 /></button>
                    </div>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="grid justify-items-center gap-2 py-10">
            <UserRoundSearch aria-hidden="true" />
            <b>{teachersOnly ? 'Aucun enseignant trouvé' : 'Aucun utilisateur trouvé'}</b>
            <p>Essayez un autre nom ou modifiez les filtres.</p>
          </div>
        )}
        {teachersOnly && results.length > 0 && <div className="teacher-pages">
          <span role="status">Affichage de <b>{start + 1}</b> à <b>{start + visible.length}</b> sur <b>{results.length}</b></span>
          <div role="group" aria-label="Pagination">
            <button aria-label="Précédent" disabled={current === 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft /><span>Précédent</span>
            </button>
            {Array.from({ length: Math.min(3, pages) }, (_, i) =>
              Math.max(1, Math.min(current - 1, pages - 2)) + i).map(n =>
              <button key={n} aria-current={current === n ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>)}
            <button aria-label="Suivant" disabled={current === pages} onClick={() => setPage(current + 1)}>
              <span>Suivant</span><ChevronRight />
            </button>
          </div>
        </div>}
      </article>
      {children}
    </main>
  )
}
