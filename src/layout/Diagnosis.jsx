import { useState } from 'react'
import api from '../services/apiService'
import { message } from './school'
import { formatMinutes } from './weeklyHours'
import { diagnose } from './diagnose'

export default function Diagnosis({ id, name, groups }) {
  const [report, setReport] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function check() {
    setBusy(true)
    setError('')
    setReport(null)
    try {
      const [grid, availability] = await Promise.all([
        api.get('emplois-du-temps/'), api.get('disponibilites/' + id + '/'),
      ])
      setReport({ ...diagnose(grid, id, availability), day: availability.jour_libre })
    } catch (err) { setError(message(err)) }
    finally { setBusy(false) }
  }
  return <div className="my-2">
    <button type="button" className="action" disabled={busy} onClick={check}>
      {busy ? 'Analyse en cours…' : 'Diagnostiquer ' + name}
    </button>
    {error && <p role="alert">{error}</p>}
    {report && <div className="plan-warning" role="status">
      <b>{name} · Toutes les classes · Moyenne par semaine</b>
      <p>{formatMinutes(report.placed + report.missing)} demandées · {formatMinutes(report.placed)} placées · {formatMinutes(report.missing)} restantes</p>
      <p>{report.capacity} créneaux autorisés, dont {report.free} encore libres.
        {report.day && ' Jour libre : ' + report.day + '.'}</p>
      {report.hourly && report.missing > report.free * 60 &&
        <p>Il manque au moins {formatMinutes(report.missing - report.free * 60)} de disponibilité dans la grille actuelle, avant même de vérifier les classes.</p>}
      {report.classes.map(w => <details key={w.classe_id} className="my-2">
        <summary className="cursor-pointer">{groups.find(g => g.id === w.classe_id)?.libelle ?? w.classe_id ?? 'Sans classe'} · {formatMinutes(w.heures * 60)} · {
          !w.classe_id ? 'Aucune classe affectée' : !report.free ? 'Enseignant complet' :
          !w.common.length ? 'Classe occupée à chaque créneau libre' :
          w.common.length + ' créneau(x) en commun'}</summary>
        {w.classe_id && w.common.length > 0 ? <>
          <p>{w.common.map(s => s.day + ' ' + s.time).join(', ')}</p>
          <p>{w.doubles.length} début(s) possible(s) pour deux créneaux consécutifs.</p>
        </> : <p>Vérifiez les affectations et les disponibilités de {name}.</p>}
      </details>)}
      <small>Un même créneau peut apparaître pour plusieurs classes. Vérifiez la durée des séances et les jumelages avant de déplacer un cours.</small>
    </div>}
  </div>
}
