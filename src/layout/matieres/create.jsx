import { useEffect, useRef, useState } from 'react'
import { message } from '../school'

const levels = ['6EME', '5EME', '4EME', '3EME', '2NDE', '1ERE', 'TLE']

export function SubjectForm({ title, item = {}, classes, save, cancel }) {
  const dialog = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setBusy(true)
    try {
      const fields = item.remove ? {} : { libelle: data.get('libelle').trim(),
        ...(classes ? { niveau: data.get('niveau') } : { code: data.get('code').trim() }) }
      await save(fields)
    } catch (err) { setError(message(err)) }
    finally { setBusy(false) }
  }

  return <dialog ref={dialog} onCancel={e => busy ? e.preventDefault() : cancel()} aria-labelledby="subject-title"
    className="m-auto w-md max-w-[92vw] rounded-2xl bg-[var(--surface)] p-5 text-inherit backdrop:bg-black/40">
    <form onSubmit={submit} autoComplete="off">
      <h2 id="subject-title">{title}</h2>
      {item.remove ? <p>Confirmer la suppression définitive de {item.libelle} ?</p> : <>
        {classes ? <label>Niveau<select name="niveau" defaultValue={item.niveau}>
          {levels.map(level => <option key={level}>{level}</option>)}
        </select></label> : <label>Code<input required name="code" maxLength={40} defaultValue={item.code} /></label>}
        <label>Libellé<input required name="libelle" maxLength={classes ? 80 : 140} defaultValue={item.libelle} /></label>
      </>}
      {error && <div role="alert" className="plan-warning">{error}</div>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} className="action" onClick={cancel}>Annuler</button>
        <button disabled={busy} className="action primary">{item.remove ? 'Supprimer' : 'Enregistrer'}</button>
      </div>
    </form>
  </dialog>
}

export default function Create(props) {
  return <SubjectForm {...props} title={'Ajouter une ' + props.label} />
}
