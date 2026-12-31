import { useEffect, useState } from 'react'
import { CalendarDays, Download, Printer } from 'lucide-react'
import api from '../services/apiService'
import { message, useResource } from './school'
import ResourceState from './ResourceState'
import SchoolLogo from './SchoolLogo'
import Hours from './Hours'
import Unplaced from './Unplaced'
import { gridRows } from './gridRows'
import WeeklyHours, { HoursReference } from './WeeklyHours.jsx'
import { formatMinutes, isEPS, isFrench, levelFor, suggest, weeklyMinutes } from './weeklyHours'
import ServiceHours from './ServiceHours'
import { replaceSubject, subjectRows } from './subjectAssignments'
import { courseRange, readEnds, sciencePeriods } from './courseTime'
import Catalog from './matieres'
import './planner.css'

const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']
const halves = days.flatMap(jour => ['matin', 'apres_midi'].map(periode => ({ jour, periode })))
  .filter(({ jour, periode }) => jour !== 'mercredi' || periode !== 'apres_midi')
const toggle = (items, id) => items.includes(id) ? items.filter(x => x !== id) : [...items, id]
const schedulePath = 'emplois-du-temps/'

function TeacherSettings({ teacher, groups, changed, pending, hours }) {
  const catalog = useResource('matieres/')
  const assignment = useResource('affectations/' + teacher.id + '/')
  const availability = useResource('disponibilites/' + teacher.id + '/')
  const [subjectId, setSubjectId] = useState('')
  const [modified, setModified] = useState(false)
  if (!assignment.data || !availability.data) return <>
    <ResourceState resource={assignment} /><ResourceState resource={availability} />
  </>
  const ids = teacher.matieres_ids ?? [teacher.matiere_id]
  const subjects = ids.map(id => catalog.data?.find(item => item.id === id) ?? { id, libelle: 'Matière ' + id })
  const multiple = subjects.length > 1
  const subject = multiple ? subjects.find(s => String(s.id) === subjectId) : subjects[0]
  const legacy = multiple && !assignment.data.volumes?.length && !!assignment.data.heures_hebdomadaires
  return <>
    <ResourceState resource={catalog} />
    {multiple && <label>Matière
      <select disabled={!catalog.data} value={subjectId} onChange={event => {
        if (modified && !confirm('Abandonner les modifications non enregistrées de cette matière ?')) return
        setSubjectId(event.target.value)
        if (modified) { setModified(false); changed(false) }
      }}>
        <option value="">Choisir une matière</option>
        {subjects.map(s => <option key={s.id} value={s.id}>
          {s.libelle}{s.facultative ? ' (facultative)' : ''} · {formatMinutes(weeklyMinutes(subjectRows(assignment.data, s.id)))}
        </option>)}
      </select>
    </label>}
    {legacy && <p className="plan-warning">Ancien total de {assignment.data.heures_hebdomadaires} h sans détail par matière.
      Classes concernées : {groups.filter(g => assignment.data.classes_ids.includes(g.id)).map(g => g.libelle).join(', ') || 'aucune'}.
      Répartissez ces heures matière par matière.</p>}
    {subject && <SettingsForm key={subject.id} subjects={[subject]} catalogReady={!!catalog.data}
      {...{ teacher, groups, pending, hours, multiple, legacy }}
      changed={value => { setModified(value); changed(value) }}
      initial={assignment.data} slots={availability.data}
      onAssignment={assignment.update} onAvailability={availability.update} />}
  </>
}

function SettingsForm({ subjects, catalogReady, teacher, groups, changed, pending, initial, slots, hours,
  multiple, legacy, onAssignment, onAvailability }) {
  const subject = subjects[0]
  const saved = subjectRows(initial, subject.id)
  const [classes, setClasses] = useState(() => multiple ? saved.map(row => row.classe_id) : initial.classes_ids ?? [])
  const [hasDetails, setHasDetails] = useState(Boolean(initial.volumes?.length))
  const [manualHours, setManualHours] = useState(initial.heures_hebdomadaires ?? 0)
  const [detailed, setDetailed] = useState(multiple || hasDetails || (!initial.heures_hebdomadaires && !classes.length))
  const [draft, setDraft] = useState(saved)
  const selected = classes.map(id => groups.find(g => g.id === id)).filter(Boolean)
  const rows = selected.map(group => {
    const existing = draft.find(r => r.classe_id === group.id && r.matiere_id === subject.id)
    if (existing) return existing
    const serie = initial.volumes?.find(r => r.classe_id === group.id)?.serie || levelFor(group)
    const { minutes, quinzaine } = suggest(subject, serie)
    return { classe_id: group.id, matiere_id: subject.id, minutes, quinzaine, serie }
  })
  const volumes = rows.filter(r => r.minutes || r.quinzaine)
  const combined = replaceSubject(initial, subject.id, volumes)
  const clearing = multiple && saved.length > 0 && !classes.length
  const [free, setFree] = useState(slots.jour_libre ?? '')
  const [available, setAvailable] = useState(() => halves.flatMap(({ jour, periode }, i) =>
    slots.disponibilites == null || slots.disponibilites.some(s => s.jour === jour && s.periode === periode) ? [i] : []))
  const [notice, setNotice] = useState('')
  const temporary = teacher.statut === 'vacataire'
  const college = teacher.cycle === 'college'
  const eligible = college ? groups.filter(g => ['6EME', '5EME', '4EME', '3EME'].includes(g.niveau)) : groups
  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    if (detailed && (!catalogReady || (!classes.length && !clearing) || classes.length !== volumes.length)) {
      return setNotice('Indiquez les heures de chaque classe sélectionnée ou décochez la classe.')
    }
    if (legacy && !confirm('Remplacer le total global par cette première matière ? Vous devrez ensuite enregistrer les autres matières séparément.')) return
    if (clearing && !confirm('Retirer toutes les classes pour ' + subject.libelle + ' ?')) return
    pending(true)
    let partial = false
    try {
      const assignment = await api.patch('affectations/' + teacher.id + '/', {
        duree_seance: Number(fields.get('duration')),
        ...(detailed ? combined : { classes_ids: classes, heures_hebdomadaires: Number(fields.get('hours')),
          ...(hasDetails ? { volumes: [] } : {}) }),
      })
      onAssignment(assignment)
      setHasDetails(detailed)
      partial = true
      changed(true)
      const availability = await api.patch('disponibilites/' + teacher.id + '/', {
        jour_libre: free || null,
        ...(temporary && { disponibilites: available.map(i => halves[i]) }),
      })
      onAvailability(availability)
      changed(false)
      setNotice(multiple ? subject.libelle + ' · Enregistré. Vous pouvez choisir une autre matière.' : 'Affectations et disponibilités enregistrées.')
    } catch (err) {
      setNotice((partial ? 'Affectations enregistrées. Échec des disponibilités. ' : '') + message(err))
    } finally { pending(false) }
  }
  function dirty() {
    setNotice('')
    changed(true)
  }
  return <form onSubmit={save} onChange={dirty}>
    {!multiple && <p className="text-sm">{subject.libelle}{subject.facultative && ' (facultative)'}</p>}
    <fieldset><legend>Classes ({classes.length})</legend>
      {eligible.map(g => <button type="button" key={g.id} aria-pressed={classes.includes(g.id)}
        onClick={() => { dirty(); setClasses(toggle(classes, g.id)) }}>{classes.includes(g.id) && '✓ '}{g.libelle}</button>)}
      {!eligible.length && <a href="#classes">Créer une classe</a>}
    </fieldset>
    {!detailed && <label>Total à répartir par semaine (h)
      <input required type="number" min="0" max="120" name="hours"
        value={manualHours} onChange={e => setManualHours(e.target.value)} />
    </label>}
    {(multiple || classes.length > 0 || !detailed) && <div className="mt-3">
      {multiple && <p>{subject.libelle} · {formatMinutes(weeklyMinutes(rows))} / semaine</p>}
      <ServiceHours label={multiple ? 'Toutes matières' : 'Total'} compact total={detailed ? weeklyMinutes(combined.volumes) : Number(manualHours) * 60}
        limit={teacher.service_normal_minutes} />
      {detailed && selected.length > 0 && catalogReady && <WeeklyHours groups={selected} subjects={subjects} rows={rows}
        continuousHours={hours && sciencePeriods(hours).length > 0}
        onChange={next => { dirty(); setDraft([...draft.filter(r => !classes.includes(r.classe_id)), ...next]) }} />}
    </div>}
    <details className="mt-2" open={temporary || !!slots.jour_libre}>
      <summary>Disponibilités{free && ' · ' + free + ' libre'}</summary>
      <label>Jour libre<select value={free} onChange={e => setFree(e.target.value)}>
        <option value="">Aucun</option>{days.map(day => <option key={day}>{day}</option>)}
      </select></label>
      {temporary && <fieldset><legend>Demi-journées disponibles</legend>
        <p>Mercredi après-midi réservé au sport et aux interclasses.</p>
        {halves.map(({ jour, periode }, i) => <button key={i} type="button" disabled={free === jour}
          aria-pressed={free !== jour && available.includes(i)}
          onClick={() => { dirty(); setAvailable(toggle(available, i)) }}>
          {jour} {periode === 'matin' ? 'matin' : 'après-midi'}
        </button>)}
        {!available.length && <p>Aucun cours ne pourra être placé.</p>}
      </fieldset>}
    </details>
    <details>
      <summary>Répartition et durée des séances</summary>
      {!multiple && <label>Répartition des heures / semaine
        <select value={detailed ? 'detail' : 'total'} onChange={e => setDetailed(e.target.value === 'detail')}>
          <option value="total">Total à répartir</option>
          <option value="detail">Par classe et matière</option>
        </select>
      </label>}

      <label>Durée<select name="duration" defaultValue={initial.duree_seance ?? 1}>
        <option value="1">1 h</option><option value="2">2 h</option>
      </select></label>

      {subjects.some(isFrench) && <small className="block">
        Français · Le générateur privilégie une séance de 2 h par classe et par semaine.
        Sans créneau double, il essaie deux séances de 1 h.
      </small>}
      {subjects.some(isEPS) && <small>EPS · Deux périodes consécutives sans pause. La séance doit finir avant la récréation du matin ou commencer à partir de 15 h.</small>}
      <HoursReference />
    </details>
    <button className="action primary w-full" disabled={detailed && ((!classes.length && !clearing) || !catalogReady)}>
      {multiple ? 'Enregistrer · ' + subject.libelle : 'Enregistrer les affectations'}
    </button>
    <p role="status">{notice}</p>
  </form>
}

function ScienceCell({ lesson }) {
  return <div className="science-diagonal">
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M0 0H100V100Z" fill="var(--soft)" />
      <path d="M0 0L100 100" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
    {lesson.pair.map(part => <div key={part.debut} className="science-part">
      <b title={part.matiere}>{/svt|s\.v\.t|vie|naturelles/i.test(part.matiere) ? 'SVT' : 'PC'}</b>
      <span>{part.classe}</span>
      <span>{part.enseignant}</span>
      <time>{courseRange(part.debut, { [part.debut]: part.fin })}</time>
      {part.quinzaine && <span>Par quinzaine</span>}
    </div>)}
  </div>
}

function Grid({ ends, result, staff, groups, view }) {
  const { horaires, seances, non_placees } = result
  const times = horaires.debut_cours.split(',').map(t => t.trim().slice(0, 5))
  const subjects = [...new Set(seances.map(s => s.matiere))]
  const morning = horaires.nombre_cours_matin
  const rows = gridRows(times, ends, morning, seances, days, horaires.pauses)
  const conflicts = seances.filter(s => {
    const start = times.indexOf(s.debut.slice(0, 5))
    return s.jour.toLowerCase() === 'mercredi' && start >= 0 && start + s.duree > morning
  })
  const teacher = staff.find(t => view === 'enseignants/' + t.id + '/')
  const placed = seances.filter(s => !conflicts.includes(s)).reduce((n, s) =>
    n + (s.minutes ?? s.duree * 60) / (s.quinzaine ? 2 : 1), 0)
  return <>
    {conflicts.length > 0 && <div role="alert" className="plan-warning">
      Le serveur a placé des cours pendant les activités du mercredi. Cours à reprogrammer
      <ul>{conflicts.map((s, i) => <li key={i}>{s.debut} · {s.classe} · {s.matiere} · {s.enseignant}</li>)}</ul>
    </div>}
    <Unplaced warnings={non_placees} staff={staff} groups={groups} hours={horaires} />
    {result.facultatives_non_placees?.length > 0 && <details className="my-3 rounded-lg bg-[var(--soft)] p-3">
      <summary>Cours facultatifs non placés · {formatMinutes(result.facultatives_non_placees.reduce((sum, row) => sum + row.heures * 60, 0))}</summary>
      {result.facultatives_non_placees.map(row => <p key={row.enseignant_id + '-' + row.classe_id}>
        {groups.find(g => g.id === row.classe_id)?.libelle ?? (row.classe_id || 'Sans classe')} · {staff.find(t => t.id === row.enseignant_id)?.name_compet ?? row.enseignant_id} · {formatMinutes(row.heures * 60)}
      </p>)}
    </details>}
    <p className="grid-hint">Faites défiler la grille horizontalement pour voir les autres jours.</p>
    <div className="schedule-scroll my-4 overflow-x-auto" role="region" tabIndex={0} aria-label="Grille hebdomadaire">
      <table>
        <thead><tr><th>Heure</th>{days.map(d => <th key={d}>{d}</th>)}</tr></thead>
        <tbody>{rows.map(({ time, end, labelSpan, period, afterBreak, cells, pause, activitySpan }) => pause ?
          <tr key={time} className="recess">
            <th scope="row">{courseRange(time, { [time]: end })}</th>
            <td colSpan={days.length}>{pause}</td>
          </tr> : <tr key={time} className={afterBreak ? 'after-break' : ''}>
          {labelSpan > 0 && <th scope="row" rowSpan={labelSpan}>{courseRange(time, ends)}</th>}
          {days.map(day => {
            if (day === 'mercredi' && period >= morning) {
              return activitySpan && <td key={day} rowSpan={activitySpan}
                className="bg-[var(--soft)] text-center text-[var(--accent)]">
                <b>Activités</b><br />Sport et interclasses
              </td>
            }
            const cell = cells[day]
            if (cell === null) return null
            if (!cell) return <td key={day} />
            const paired = cell.entries.length === 1 && cell.entries[0].lesson.pair
            const merged = !paired && cell.entries.length === 1 && cell.until > cell.first
            return <td key={day} rowSpan={cell.until - cell.first + 1}
              className={paired ? 'science-cell' : merged ? 'merged-lesson' : undefined}
              style={merged ? { '--tone': (subjects.indexOf(cell.entries[0].lesson.matiere) * 137 + 210) % 360 } : undefined}>
              {cell.entries.map(({ lesson: s, start, end }) => s.pair
                ? <ScienceCell lesson={s} key={s.classe_id + '-' + start} />
                : <div key={s.classe_id + '-' + s.enseignant_id + '-' + start}
                className="lesson p-1" style={{ '--tone': (subjects.indexOf(s.matiere) * 137 + 210) % 360 }}>
                <b>{s.matiere}</b>{s.classe} · {s.enseignant}
                <small className="block">{courseRange(start, { [start]: end })}{s.quinzaine && ' par quinzaine'}</small>
              </div>)}
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </div>
    {teacher ? <ServiceHours label="Cours placés" total={placed} limit={teacher.service_normal_minutes} />
      : <b>{formatMinutes(placed)} placées par semaine en moyenne</b>}
  </>
}

function Planning({ account }) {
  const school = account.etablissement
  const schoolName = school?.nom || school?.ecole_name?.libelle
  const staff = useResource('enseignants/')
  const groups = useResource('classes/')
  const hours = useResource('horaires-cours/')
  const ends = readEnds(account, hours.data)
  const [view, setView] = useState('')
  const grid = useResource(schedulePath + view)
  const [pdfError, setPdfError] = useState(false)
  async function download() {
    setPdfError(false)
    try {
      const { downloadSchedule } = await import('./schedulePdf')
      const panel = document.getElementById('grille')
      await downloadSchedule(panel.querySelector('[aria-label="Grille hebdomadaire"] table'),
        panel.querySelector('select').selectedOptions[0].text, schoolName, panel.querySelector('.school-heading img'))
    } catch {
      setPdfError(true)
    }
  }
  const [teacherId, setTeacherId] = useState('')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const teacher = staff.data?.find(t => String(t.id) === teacherId)
  async function generate() {
    if (!confirm('Générer la semaine pour tout l’établissement et remplacer la grille précédente ?')) return
    setBusy(true)
    try {
      const result = await api.post(schedulePath + 'generer/')
      if (view) setView('')
      else grid.update(result)
      setNotice('Grille enregistrée.')
      document.getElementById('grille')?.scrollIntoView({ block: 'start' })
    } catch (err) { setNotice(message(err)) }
    finally { setBusy(false) }
  }
  return <div className="plan-columns">
    <article>
      <details open={!hours.data && !hours.loading}><summary>Horaires de cours</summary>
      {hours.data && <p>{hours.data.debut_cours.split(',').map(start => courseRange(start, ends)).join(' · ')}</p>}
      <a href="#horaires">{hours.data ? 'Consulter ou modifier les horaires' : 'Configurer les horaires'}</a>
      </details>
      <fieldset disabled={busy} className="plan-settings">
        <h2 className="mt-5">Affectations</h2>
        <ResourceState resource={staff} /><ResourceState resource={groups} />
        <label>Enseignant<select value={teacherId} onChange={e => {
          if (!dirty || confirm('Abandonner les modifications non enregistrées ?')) {
            setDirty(false)
            setTeacherId(e.target.value)
          }
        }}>
          <option value="">Choisir un enseignant</option>
          {staff.data?.map(t => <option key={t.id} value={t.id}>{t.name_compet} · {t.statut}</option>)}
        </select></label>
        {teacher && groups.data && <TeacherSettings key={teacher.id} teacher={teacher} groups={groups.data} hours={hours.data}
          pending={setBusy} changed={value => { setDirty(value); if (!value) grid.retry() }} />}
        <a href="/enseignants">Gérer les enseignants</a>
      </fieldset>
      <p role="status" className="mt-3">{notice}</p>
      {dirty && <p>Enregistrez vos modifications avant de générer.</p>}
      <button className="action primary mt-3 w-full gap-2" disabled={busy || dirty || grid.loading || !hours.data}
        onClick={generate}><CalendarDays /> Générer la grille</button>
    </article>
    <article id="grille">
      {(schoolName || school?.logo) && <div className="school-heading mb-3 flex items-center gap-3">
        <SchoolLogo logo={school.logo} name={schoolName} />
        <strong className="min-w-0 break-words text-lg">{schoolName}</strong>
      </div>}
      <h2>Grille hebdomadaire</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select aria-label="Afficher la grille de" value={view} disabled={busy} onChange={e => setView(e.target.value)}>
          <option value="">Tout l’établissement</option>
          <optgroup label="Classes">{groups.data?.map(g => <option key={g.id} value={'classes/' + g.id + '/'}>{g.libelle}</option>)}</optgroup>
          <optgroup label="Enseignants">{staff.data?.map(t => <option key={t.id} value={'enseignants/' + t.id + '/'}>{t.name_compet}</option>)}</optgroup>
        </select>
        <button className="action gap-2" disabled={!grid.data || grid.loading || busy} onClick={download}>
          <Download /> Télécharger en PDF A4
        </button>
        <button className="action gap-2" disabled={!grid.data} onClick={() => window.print()}><Printer /> Imprimer</button>
      </div>
      {pdfError && <p role="alert">Téléchargement du PDF impossible. Réessayez ou utilisez Imprimer.</p>}
      {grid.error?.status === 404 ? <p>Aucune grille disponible.</p> :
        grid.error?.status === 409 ? <p>Les paramètres ont changé. Relancez la génération.</p> : <ResourceState resource={grid} />}
      {grid.data && <Grid view={view} ends={readEnds(account, grid.data.horaires)} result={grid.data} staff={staff.data ?? []} groups={groups.data ?? []} />}
    </article>
  </div>
}

export default function Planner({ account }) {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const sync = () => setHash(location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const tab = ['#matieres', '#classes', '#horaires'].includes(hash) ? hash : '#parametres'
  useEffect(() => {
    if (hash === '#grille') document.getElementById('grille')?.scrollIntoView()
  }, [hash])
  return <main className="planner">
    <h1 className="mb-5">Emploi du temps</h1>
    <div id="parametres" className="mb-4 flex flex-wrap gap-2 scroll-mt-24 print:hidden" role="group" aria-label="Configuration">
      <a href="#parametres" aria-current={tab === '#parametres' ? 'page' : undefined}>Emploi du temps</a>
      <a id="horaires" className="scroll-mt-24" href="#horaires" aria-current={tab === '#horaires' ? 'page' : undefined}>Horaires</a>
      <a id="matieres" className="scroll-mt-24" href="#matieres" aria-current={tab === '#matieres' ? 'page' : undefined}>Matières</a>
      <a id="classes" className="scroll-mt-24" href="#classes" aria-current={tab === '#classes' ? 'page' : undefined}>Classes</a>
    </div>
    {tab === '#parametres' ? <Planning account={account} /> : tab === '#horaires' ? <Hours account={account} /> : <Catalog key={tab} account={account} classes={tab === '#classes'} />}
  </main>
}
