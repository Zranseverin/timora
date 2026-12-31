import { useEffect, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { message } from '../school'

import { classLevels as levels, classKey } from './classLevels'

export function SubjectForm({ title, item = {}, classes, save, cancel }) {
  const dialog = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const multiple = classes && !item.id
  const [lines, setLines] = useState([0])
  const nextId = useRef(1)
  const [level, setLevel] = useState(() => {
    const key = classKey(item) || '6EME'
    return levels[key] ? key : ''
  })
  const [niveau, serie = ''] = level.split(' ')
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setError('')
    if (multiple) {
      const names = data.getAll('libelle').map(name => name.trim())
      if (names.some(name => !name)) return setError('Complétez ou retirez les lignes vides.')
      const keys = names.map(name => name.toUpperCase())
      const duplicate = keys.findIndex((key, i) => keys.indexOf(key) !== i)
      if (duplicate !== -1) return setError('Libellé en double — ' + names[duplicate])
      setBusy(true)
      try {
        await save({ niveau, serie, ...(names.length === 1 ? { libelle: names[0] } : { libelles: names }) })
      } catch (err) { setError(message(err)) }
      finally { setBusy(false) }
      return
    }
    setBusy(true)
    try {
      const fields = item.remove ? {} : { libelle: data.get('libelle').trim(),
        ...(classes ? { niveau, serie } : { code: data.get('code').trim() }) }
      await save(fields)
    } catch (err) { setError(message(err)) }
    finally { setBusy(false) }
  }

  return <dialog ref={dialog} onCancel={e => busy ? e.preventDefault() : cancel()} aria-labelledby="subject-title"
    className="m-auto w-md max-w-[92vw] rounded-2xl bg-[var(--surface)] p-5 text-inherit backdrop:bg-black/40">
    <form onSubmit={submit} autoComplete="off">
      <h2 id="subject-title">{title}</h2>
      {item.remove ? <p>Confirmer la suppression définitive de {item.libelle} ?</p> : <>
        {classes ? <label>Niveau et série<select required name="niveau" disabled={busy} value={level} onChange={e => setLevel(e.target.value)}>
          <option disabled value="">{item.niveau ? item.niveau + ' · Choisir la série' : 'Choisir le niveau et la série'}</option>
          {Object.entries(levels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label> : <label>Code<input required name="code" maxLength={40} defaultValue={item.code} /></label>}
        {multiple ? <>
          <div className="max-h-[42vh] overflow-y-auto p-1">
            {lines.map((id, i) => <div key={id} className="flex items-end gap-2">
              <label className="min-w-0 flex-1">Libellé {i + 1}
                <input required name="libelle" maxLength={80} disabled={busy}
                  autoFocus={id !== 0} placeholder={level ? 'Ex. ' + niveau + (serie || 'A') + (i + 1) : 'Nom de la classe'} />
              </label>
              {lines.length > 1 && <button type="button" className="action min-h-11 min-w-11"
                aria-label={'Retirer la ligne ' + (i + 1)} disabled={busy}
                onClick={() => { setLines(lines.filter(line => line !== id)); setError('') }}>
                <Trash2 size={18} aria-hidden="true" />
              </button>}
            </div>)}
          </div>
          <button type="button" disabled={busy} className="action mt-2 gap-2"
            onClick={() => { setLines([...lines, nextId.current++]); setError('') }}>
            <Plus size={18} aria-hidden="true" /> Ajouter une ligne
          </button>
        </> : <label>Libellé<input required name="libelle" maxLength={classes ? 80 : 140} defaultValue={item.libelle} /></label>}
      </>}
      {error && <div role="alert" className="plan-warning">{error}</div>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} className="action" onClick={cancel}>Annuler</button>
        <button disabled={busy} className="action primary">{item.remove ? 'Supprimer' : busy ? 'Enregistrement…' : lines.length > 1 ? 'Enregistrer les ' + lines.length + ' classes' : 'Enregistrer'}</button>
      </div>
    </form>
  </dialog>
}

export default function Create(props) {
  return <SubjectForm {...props} title={props.classes ? 'Ajouter une ou plusieurs classes' : 'Ajouter une matière'} />
}
