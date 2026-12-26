import { columns, formatMinutes, levelFor, levels, subjects, suggest } from './weeklyHours'

import { useRef } from 'react'

export function HoursReference() {
  const dialog = useRef(null)
  return <>
    <button className="action mt-2" type="button" aria-haspopup="dialog"
      onClick={() => dialog.current.showModal()}>Tableau des heures par niveau</button>
    <dialog ref={dialog} className="weekly-hours m-auto w-[96vw] max-w-[1400px] rounded-xl bg-[var(--surface)] p-4 text-inherit backdrop:bg-black/40"
      aria-labelledby="volumes-title">
    <h2 id="volumes-title">Heures hebdomadaires par niveau
      <button className="action" type="button" onClick={() => dialog.current.close()}>Fermer</button>
    </h2>
    <div className="max-h-[65vh] overflow-auto" tabIndex={0}>
      <table className="weekly-reference">
        <thead><tr><th>Discipline</th>{columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{subjects.map(([name, , values, notes]) => <tr key={name}>
          <th>{name}</th>
          {columns.map((c, i) => <td key={c}>
            {notes?.[i] || (name === 'LV2' && values[i] === 2 ? '2 fac.' : values[i] || '—')}
          </td>)}
        </tr>)}</tbody>
        <tfoot><tr><th>Total avec options</th>{columns.map((c, i) =>
          <td key={c}>{formatMinutes(subjects.reduce((sum, [, , values, notes]) =>
            sum + (values[i] || 0) * 60 + (notes?.[i]?.includes('QZ') ? 60 : 0), 0))}</td>
        )}</tr></tfoot>
      </table>
    </div>
    <small>Fac. = facultatif · QZ = une fois par quinzaine. LV2 = allemand ou espagnol.</small>
    </dialog>
  </>
}

export default function WeeklyHours({ groups, subjects, rows, onChange, continuousHours }) {
  function patch(row, fields) {
    onChange(rows.map(r => r === row ? { ...r, ...fields } : r))
  }
  return <div className="weekly-hours min-w-0">
    {!groups.length && <p>Sélectionnez les classes de cet enseignant.</p>}
    {groups.map(group => {
      const entries = rows.filter(r => r.classe_id === group.id)
      const level = levelFor(group) && levels[group.niveau]?.length === 1
        ? levelFor(group) : entries[0]?.serie ?? levelFor(group)
      const scienceBlock = subjects.some(subject => suggest(subject, level).scienceBlock)
      return <section key={group.id} className="my-3 rounded-xl border border-[var(--line)] p-3">
        <b>{group.libelle}</b>
        {scienceBlock ? <div className="my-2 rounded-lg bg-[var(--soft)] p-2">
          <b>Sciences · 3 h consécutives</b>
          <p>Physique-Chimie 1 h 30 et SVT 1 h 30, sans pause. Affectez chaque matière à son enseignant pour cette classe.</p>
          {continuousHours === false && <div role="alert" className="plan-warning">
            Aucun créneau continu de 3 h. <a href="#horaires">Vérifier les horaires</a>
          </div>}
        </div> : entries.some((row, i) => suggest(subjects[i], level).science) && level &&
          <p className="my-2 rounded-lg bg-[var(--soft)] p-2">
            Les séances de Physique-Chimie et de SVT sont indépendantes.
          </p>}
        {levels[group.niveau]?.length > 1 && <label>Niveau et série
          <select value={level} required onChange={e => onChange(rows.map(r => {
            if (r.classe_id !== group.id) return r
            const serie = e.target.value
            const subject = subjects.find(s => s.id === r.matiere_id)
            const { minutes, quinzaine } = suggest(subject, serie)
            return { ...r, serie, minutes, quinzaine }
          }))}>
            <option value="">Choisir une série</option>
            {levels[group.niveau].map(s => <option key={s}>{s}</option>)}
          </select>
        </label>}
        {entries.map(row => {
          const subject = subjects.find(s => s.id === row.matiere_id)
          const preset = suggest(subject, level)
          const upperScience = preset.science && ['2NDE', '1ERE', 'TLE'].includes(group.niveau)
          const oldDuration = upperScience && (row.quinzaine === 90 || row.minutes === 90 ||
            (['2nde A', '1re D'].includes(level) && row.minutes === preset.minutes - 30))
          if (preset.scienceBlock) {
            const valid = !row.quinzaine && [0, 90].includes(row.minutes)
            return <label key={row.matiere_id}>{subject.libelle}
              <select required value={valid ? row.minutes : ''}
                onChange={e => patch(row, { minutes: Number(e.target.value), quinzaine: 0 })}>
                {!valid && <option value="">Confirmer le volume hebdomadaire</option>}
                <option value="90">1 h 30 chaque semaine</option>
                <option value="0">Non affectée à cet enseignant</option>
              </select>
            </label>
          }
          return <div key={row.matiere_id} className="mt-2 border-t border-[var(--line)] pt-2">
            <b>{subject.libelle}</b>
            {oldDuration && <p className="plan-warning">Ancien volume détecté. Vérifiez les heures et appliquez le tableau pour passer aux séances de 2 h.</p>}
            <div className="grid grid-cols-2 gap-2">
              <label>Heures / sem.
                <input type="number" min="0" max="120" step="0.5" required value={row.minutes === '' ? '' : row.minutes / 60}
                  onChange={e => patch(row, { minutes: e.target.value === '' ? '' : Number(e.target.value) * 60 })} />
              </label>
              <label>En plus / 15 jours
                <select value={row.quinzaine} onChange={e => patch(row, { quinzaine: Number(e.target.value) })}>
                  <option value="0">Aucun</option>
                  {upperScience && row.quinzaine === 90 && <option disabled value="90">1 h 30 (ancien volume)</option>}
                  {upperScience ? <option value="120">2 h</option> : <option value="90">1 h 30</option>}
                </select>
              </label>
            </div>
            {row.minutes !== '' && <small>{formatMinutes(row.minutes)} par semaine{row.quinzaine > 0 && ' + ' + formatMinutes(row.quinzaine) + ' par quinzaine'}</small>}
            {preset.sessions.length > 0 && row.minutes === preset.minutes && row.quinzaine === preset.quinzaine ?
              <div className="mt-2">
                <small>Séances prévues par le tableau</small>
                <ol className="mt-1 flex flex-wrap gap-1">
                  {preset.sessions.map((minutes, i) => <li key={i} className="rounded-md bg-[var(--soft)] px-2 py-1 text-sm">
                    {formatMinutes(minutes)}{preset.quinzaine && i === preset.sessions.length - 1 ? ' / quinzaine' : ''}
                  </li>)}
                </ol>
              </div> :
              level && <small className="block mt-1">{preset.note || (preset.minutes ? 'Tableau · ' + formatMinutes(preset.minutes) : 'Aucun volume indiqué')}</small>}
            {(preset.minutes > 0 || preset.optional) && <button type="button" className="action mt-2"
              onClick={() => patch(row, { minutes: preset.optional ? 120 : preset.minutes, quinzaine: preset.quinzaine })}>
              {preset.optional ? 'Ajouter les 2 h facultatives' : 'Appliquer le tableau'}
            </button>}
          </div>
        })}
      </section>
    })}
  </div>
}
