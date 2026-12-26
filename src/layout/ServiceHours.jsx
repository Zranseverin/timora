import { formatMinutes, splitService } from './weeklyHours'

export default function ServiceHours({ total, limit, label }) {
  const service = splitService(total, limit)
  return <output className="block rounded-lg bg-[var(--soft)] p-3">
    <b>{label} · {formatMinutes(total)} / semaine en moyenne</b>
    {service ? <>
      <span className="block">Heures normales · {formatMinutes(service.normal)}</span>
      <span className={service.extra ? 'font-bold text-[var(--accent)]' : ''}>
        Heures supplémentaires · {formatMinutes(service.extra)}
      </span>
    </> : <small className="block">Service normal indisponible.</small>}
  </output>
}
