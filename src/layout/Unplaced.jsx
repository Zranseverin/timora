import Diagnosis from './Diagnosis'
import { useState } from 'react'
import api from '../services/apiService'
import { message } from './school'
import { formatMinutes } from './weeklyHours'
import { sciencePeriods } from './courseTime'

function CheckPair({ ids, periods }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  async function check() {
    setBusy(true)
    try {
      const constraints = await Promise.all(ids.map(id => api.get('disponibilites/' + id + '/')))
      const common = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'].flatMap(day =>
        periods.filter(half => !(day === 'mercredi' && half === 'apres_midi') &&
          constraints.every(c => c.jour_libre !== day && (c.disponibilites == null ||
            c.disponibilites.some(d => d.jour === day && d.periode === half))))
          .map(half => day + (half === 'matin' ? ' matin' : ' après-midi')))
      setResult(common.length
        ? 'Disponibilités communes avant placement des autres cours — ' + common.join(', ') + '. Vérifiez les cours déjà placés sur ces demi-journées.'
        : 'Aucune demi-journée commune avec 3 h continues. Vérifiez les jours libres et les disponibilités des deux enseignants.')
    } catch (error) { setResult(message(error)) }
    finally { setBusy(false) }
  }
  return <>
    <button className="action mt-2" disabled={busy} onClick={check}>Vérifier les disponibilités communes</button>
    <div role="status">{result}</div>
  </>
}

export default function Unplaced({ warnings, staff, groups, hours }) {
  const byClass = new Map()
  for (const w of warnings) {
    if (!byClass.has(w.classe_id)) byClass.set(w.classe_id, [])
    byClass.get(w.classe_id).push(w)
  }
  const periods = sciencePeriods(hours)
  return <>
    {[...new Set(warnings.map(w => w.enseignant_id))].map(id =>
      <Diagnosis key={id} id={id} groups={groups}
        name={staff.find(t => t.id === id)?.name_compet ?? 'Enseignant ' + id} />)}
    {[...byClass].map(([id, rows]) => {
    const group = groups.find(g => g.id === id)
    const ids = rows.filter(w => w.heures === 1.5).map(w => w.enseignant_id)
    return <div className="plan-warning" key={id ?? 'none'}>
      <b>{id ? 'Classe ' + (group?.libelle ?? id) : 'Sans classe'} · Volume non placé — {formatMinutes(rows.reduce((n, w) => n + w.heures * 60, 0))}</b>
      {rows.map(w => <div key={w.enseignant_id}>
        {staff.find(t => t.id === w.enseignant_id)?.name_compet ?? 'Enseignant ' + w.enseignant_id}
        {' · '}{formatMinutes(w.heures * 60)}
      </div>)}
      {id && ids.length === 2 && <>
        <div>Pour jumeler Physique-Chimie et SVT, il faut 3 h sans pause sur une même demi-journée.</div>
        {periods.length ? <CheckPair key={ids.join('-')} ids={ids} periods={periods} /> :
          <div>Aucun bloc de 3 h dans les horaires. <a href="#horaires">Vérifier les horaires</a></div>}
      </>}
    </div>
  })}
  </>
}
