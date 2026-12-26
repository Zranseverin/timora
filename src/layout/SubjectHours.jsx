import { hoursByLevel } from './weeklyHours'

export default function SubjectHours({ subject, children }) {
  const groups = hoursByLevel(subject)
  return <details className="w-full text-sm">
    <summary className="cursor-pointer font-semibold">{children}Horaires par niveau</summary>
    {groups.length ? <>
      <dl>
        {groups.map(([hours, levels]) => <div key={hours}
          className="flex flex-wrap justify-between gap-2 border-b border-[var(--line)] py-2">
          <dt className="min-w-0 flex-auto basis-1/2">{levels.join(', ')}</dt>
          <dd className="font-semibold">{hours}</dd>
        </div>)}
      </dl>
      <small>Heures hebdomadaires. — = aucun cours prévu.
        {groups.some(([hours]) => hours.includes('QZ')) && ' QZ = une fois par quinzaine.'}</small>
    </> : <p>Cette matière ne figure pas dans la grille horaire.</p>}
  </details>
}
