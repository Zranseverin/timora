import { School, Users, Calendar, Check, CircleDashed, CircleCheck } from 'lucide-react'

const stats = [
  [School, '21', 'Classes', '21 sur 21 créées'],
  [Users, '34', 'Enseignants', '2 sans disponibilités'],
  [Calendar, '412 / 420', 'Séances placées', '8 à placer à la main'],
  [Check, '0', 'Conflits', 'Aucun conflit détecté'],
]
const quality = [['Maths avant récré', 92], ['EPS conformes', 100], ['Équilibre des services', 87], ['Heures creuses évitées', 78]]
const days = [['Lun', 86], ['Mar', 84], ['Mer', 70], ['Jeu', 88], ['Ven', 84]]
const steps = ['Classes', 'Salles', 'Disciplines', 'Grille des langues', 'Disponibilités', 'Contraintes']
const csv = [
  ['TIMORA 2026-2027', 'Données fictives'],
  ...stats.map(([, value, label]) => [label, value]),
  ...quality.map(([label, value]) => [label, value + '%']),
  ['Jour', 'Séances'], ...days,
].map(row => row.join(';')).join('\r\n')

export default function Dashboard() {
  return (
    <main id="dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1>Tableau de bord</h1>
          <p>Suivez la configuration de l’école et les séances à placer avant validation.</p>
        </div>
        <div className="actions flex flex-wrap gap-2">
          <a className="action" href="/emploi-du-temps">Emploi du temps</a>
          <button className="action orange" disabled>Valider</button>
          <button className="action primary" popoverTarget="exports">Exporter PDF / Excel</button>
          <div popover="auto" id="exports">
            <button onClick={e => { e.currentTarget.parentElement.hidePopover(); window.print() }}>Imprimer / Enregistrer en PDF</button>
            <a href={'data:text/csv;charset=utf-8,%EF%BB%BF' + encodeURIComponent(csv)} download="timora-demo.csv">Télécharger pour Excel (.csv)</a>
          </div>
        </div>
      </div>
      <div className="tags flex flex-wrap gap-2">
        <span className="sample xl:hidden">Données fictives</span>
        <span>Année scolaire 2026-2027</span><span>Grille circulaire 2025-2026</span>
        <span>Statut · Brouillon</span><span>Version 3</span>
      </div>
      <div className="stats">
        {stats.map(([Icon, value, label, detail]) => (
          <article key={label}>
            <span className="square"><Icon /></span>
            <div><strong>{value}</strong>{label}<p>{detail}</p></div>
          </article>
        ))}
      </div>
      <div className="charts">
        <article id="planning">
          <h2>Avancement du placement <small>Version 3</small></h2>
          <div className="flex flex-wrap items-center justify-evenly gap-4 py-5">
            <div className="ring-chart"><div><strong>98 %</strong>412 / 420</div></div>
            <ul className="grid gap-3">
              <li>412 séances placées</li><li>8 à placer manuellement</li><li>0 conflit</li>
            </ul>
          </div>
        </article>
        <article id="quality">
          <h2>Qualité de la dernière génération</h2>
          {quality.map(([label, value]) => (
            <div className="metric" key={label}>
              {label}<div className="track"><div style={{width: value + '%'}} /></div><b>{value} %</b>
            </div>
          ))}
          <p>Généré le 15 décembre 2026 · 8 séances à placer manuellement</p>
        </article>
        <article id="days">
          <h2>Séances placées par jour <small>Total 412</small></h2>
          <div className="flex h-48 justify-around gap-3">
            {days.map(([day, value]) => (
              <div className="bar" key={day}>
                <b>{value}</b><div style={{height: value * 1.5}} />{day}
              </div>
            ))}
          </div>
        </article>
      </div>
      <section id="config">
        <h2>Configuration de l’école <small>4 étapes sur 6 complètes</small></h2>
        <div className="track"><div className="w-2/3" /></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {steps.map((step, i) => <article key={step} className="flex items-center gap-3">
            {i < 4 ? <CircleCheck aria-label="Terminé" /> : <CircleDashed aria-label="À compléter" />}{step}
          </article>)}
        </div>
      </section>
    </main>
  )
}
