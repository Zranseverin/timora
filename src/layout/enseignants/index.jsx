import { useState } from 'react'
import api from '../../services/apiService'
import { message, teacherRow, useResource } from '../school'
import ResourceState from '../ResourceState'
import UserList from '../UserList'
import Create from './create'
import Edit from './edit'
import View from './view'

export default function Teachers({ account }) {
  const list = useResource('enseignants/')
  const subjects = useResource('matieres/')
  const [editor, setEditor] = useState(null)
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const catalog = new Map(subjects.data?.map(s => [s.id, s.libelle]))

  async function open(user, view = false) {
    if (busy) return
    setBusy(true)
    setNotice('Chargement de la fiche…')
    try {
      const record = teacherRow(await api.get('enseignants/' + user.id + '/'))
      if (view) setSelected(record)
      else setEditor(record)
      setNotice('')
    } catch (error) { setNotice(message(error)) }
    finally { setBusy(false) }
  }

  async function remove(user) {
    if (busy || !confirm('Supprimer définitivement ' + user.name + ' ?')) return
    setBusy(true)
    try {
      await api.delete('enseignants/' + user.id + '/')
      list.update(list.data.filter(t => t.id !== user.id))
      setNotice('Enseignant supprimé.')
    } catch (error) { setNotice(message(error)) }
    finally { setBusy(false) }
  }

  async function save(fields) {
    if (!account.etablissement?.id) throw new Error('Établissement manquant.')
    const body = { ...fields, etablissement_id: account.etablissement.id }
    const saved = editor.id ? await api.patch('enseignants/' + editor.id + '/', body)
      : await api.post('enseignants/', body)
    list.update(editor.id ? list.data.map(t => t.id === editor.id ? saved : t) : [...list.data, saved])
    setEditor(null)
    setNotice('Fiche enregistrée.')
  }

  if (!list.data) return <main><ResourceState resource={list} /></main>
  const props = { save, catalog, cancel: () => setEditor(null) }
  return <UserList key={list.data.length} teachers={list.data.map(teacherRow)} notice={notice}
    catalog={catalog} onCreate={() => !busy && setEditor({})} onDelete={remove}
    onEdit={open} onView={user => open(user, true)}>
    <ResourceState resource={subjects} />
    {selected && <View teacher={selected} catalog={catalog} close={() => setSelected(null)} />}
    {editor && (editor.id ? <Edit teacher={editor} {...props} /> : <Create {...props} />)}
  </UserList>
}
