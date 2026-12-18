import { useState } from 'react'
import { Search, UserRoundSearch } from 'lucide-react'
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
  const query = normalize(search.trim())
  const results = list.filter(user =>
    (!teacherStatus || user.teacherStatus === teacherStatus) &&
    (!role || user.role === role) && (!status || user.status === status) &&
    normalize(user.name + ' ' + user.email).includes(query))

  return (
    <main className="directory">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1>{teachersOnly ? 'Enseignants' : 'Utilisateurs'}</h1>
        {!teachersOnly && <span className="sample">Données fictives</span>}
      </div>
      <article>
        {teachersOnly && <>
          <h2>Affectation des matières
            <button className="action primary" onClick={onCreate}>Ajouter un enseignant</button>
          </h2>
          <p className="mb-3" role="status">{notice}</p>
        </>}
        <div className="directory-tools">
          <label>
            <Search aria-hidden="true" />
            <input type="search" aria-label="Rechercher par nom ou e-mail" placeholder="Nom ou e-mail"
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
        </div>
        <div className="my-3 flex flex-wrap items-center justify-between gap-2">
          <p role="status">{results.length} sur {list.length} {teachersOnly ? 'enseignants' : 'utilisateurs'}</p>
          {(search || role || status || teacherStatus) && (
            <button className="min-h-11 font-semibold text-[var(--accent)]" onClick={() => {
              setSearch('')
              setRole('')
              setTeacherStatus('')
              setStatus('')
            }}>Réinitialiser</button>
          )}
        </div>
        {results.length ? (
          <table aria-label={teachersOnly ? 'Liste des enseignants' : 'Liste des utilisateurs'}>
            <thead><tr><th>{teachersOnly ? 'Enseignant' : 'Utilisateur'}</th><th>{teachersOnly ? 'Matières' : 'Rôle'}</th><th>Statut enseignant</th><th>Compte</th></tr></thead>
            <tbody>
              {results.map(user => (
                <tr key={user.id ?? user.email}>
                  <th scope="row">
                    <div className="flex items-center gap-3">
                      <Avatar user={{ name_compet: user.name }} />
                      <div className="min-w-0">{user.name}<small className="block">{user.email}</small>
                        {teachersOnly && <div className="flex flex-wrap gap-x-4">
                          <button className="subject-edit" aria-label={'Voir la fiche de ' + user.name}
                            aria-haspopup="dialog" onClick={() => onView(user)}>Voir</button>
                          <button className="subject-edit" aria-label={'Modifier ' + user.name}
                            onClick={() => onEdit(user)}>Modifier</button>
                          <button className="subject-edit" onClick={() => onDelete(user)}>Supprimer</button>
                        </div>}
                      </div>
                    </div>
                  </th>
                  <td>{!teachersOnly && user.role}
                    {teachersOnly && <SubjectAssignment teacher={user} catalog={catalog} onEdit={onEdit} />}
                  </td>
                  <td className="teacher-status">{user.teacherStatus || '—'}</td>
                  <td><span className="account-status" data-active={user.status === 'Actif'}>{user.status}</span></td>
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
      </article>
      {children}
    </main>
  )
}
