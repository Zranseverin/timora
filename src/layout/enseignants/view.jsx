import { useEffect, useRef } from 'react'
import Avatar from '../Avatar'

export default function View({ teacher, catalog, close }) {
  const dialog = useRef(null)
  const assigned = teacher.subjects

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  return <dialog ref={dialog} className="subject-dialog" aria-labelledby="teacher-view" onCancel={close}>
    <h2 id="teacher-view">Fiche de l’enseignant</h2>
    <div className="flex items-center gap-3 [overflow-wrap:anywhere]">
      <Avatar user={{ name_compet: teacher.name }} />
      <div className="min-w-0">
        <b>{teacher.name}</b>
        <small className="block">{teacher.email}</small>
      </div>
    </div>
    <dl className="my-5 grid gap-4">
      <div className="flex flex-wrap justify-between gap-2">
        <dt>Statut enseignant</dt><dd>{teacher.teacherStatus}</dd>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <dt>Compte</dt>
        <dd className="account-status" data-active={teacher.status === 'Actif'}>{teacher.status}</dd>
      </div>
      <div>
        <dt className="mb-2 font-semibold">Matières affectées</dt>
        <dd className="flex flex-wrap gap-2 [overflow-wrap:anywhere]">
          {assigned.length ? assigned.map(id =>
            <span className="subject-chip" key={id}>{catalog.get(id) ?? "#" + id}</span>
          ) : 'Aucune matière affectée.'}
        </dd>
      </div>
    </dl>
    <button className="action primary ml-auto" onClick={close}>Fermer</button>
  </dialog>
}
