// Colonnes du tableau fourni, avec les séries A1 et A2 séparées en maths.
export const levels = {
  '6EME': ['6e'], '5EME': ['5e'], '4EME': ['4e'], '3EME': ['3e'],
  '2NDE': ['2nde A', '2nde C'], '1ERE': ['1re A1', '1re A2', '1re C', '1re D'],
  TLE: ['Tle A1', 'Tle A2', 'Tle C', 'Tle D'],
}
export const columns = Object.values(levels).flat()

// Les parenthèses et les mentions de quinzaine sont conservées pour consultation.
export const subjects = [
  ['Anglais', ['anglais','ang','english'], [3,3,3,3,3,3,3,3,3,3,3,3,2,2]],
  ['Dessin / Éducation musicale', ['dessin','artsplastiques','educationmusicale','musique','edmusicale','dessinedmusicale'], Array(14).fill(1)],
  ['EDHC', ['edhc','educationauxdroitsdelhommeetalacitoyennete'], [1,1,1,1]],
  ['EPS', ['eps','educationphysiqueetsportive'], Array(14).fill(2)],
  ['Français', ['francais','fr','fra'], [5,5,6,6,4,4,4,4,3,3,4,4,3,3]],
  ['Histoire-Géographie', ['histoiregeographie','histoiregeo','hg','histgeo'], [2,2,3,4,4,4,4,4,4,4,4,4,4,4]],
  ['LV2', ['lv2','allemand','espagnol','all','esp'], [0,0,3,3,3,3,3,3,2,2,3,3,2,2]],
  ['Mathématiques', ['mathematiques','mathematique','maths','math','mat'], [4,4,4,4,3,5,4,3,6,5,5,4,8,6]],
  ['TICE', ['tice','tic','informatique'], [1,1,1,1]],
  ['Philosophie', ['philosophie','philo'], [0,0,0,0,0,0,3,3,2,2,8,8,3,3]],
  ['Physique-Chimie', ['physiquechimie','physique','pc','sciencesphysiques'], [1.5,1.5,1.5,2,4,5,1,1,5.5,5,0,0,6,5],
    ['0 + (1h30)','0 + (1h30)','0 + (1h30)','0 + (2h)','2 + (2h)','1 + 2 + (2h)','1 + (2h) QZ','1 + (2h) QZ','1 + 2h30 + (2h)','1 + 2 + (2h)','','','2 + 2 + (2h)','1 + 2 + (2h)']],
  ['SVT', ['svt','sciencesdelavieetdelaterre','sciencesnaturelles'], [1.5,1.5,1.5,2,2,2,1,1,2,3,2,2,2,5],
    ['0 + (1h30)','0 + (1h30)','0 + (1h30)','0 + (2h)','0 + (2h)','0 + (2h)','1 + (2h) QZ','1 + (2h) QZ','0 + (2h)','1 + (2h)','2h','2h','0 + (2h)','1 + 1 + (3h)']],
]

const normalize = text => (text ?? '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '')

export function levelFor(group) {
  const options = levels[group.niveau] ?? []
  if (options.length === 1) return options[0]
  const suffix = normalize(group.libelle).match(/(a[12]?|c|d)\d*$/)?.[1]
  if (group.serie) {
    const choices = options.filter(value => value.includes(' ' + group.serie))
    if (choices.length === 1) return choices[0]
    return choices.find(value => value.toLowerCase().endsWith(' ' + suffix)) ?? ''
  }
  return options.find(value => value.toLowerCase().endsWith(' ' + suffix)) ?? ''
}

function referenceFor(subject) {
  const find = text => subjects.find(([name, aliases]) =>
    normalize(name) === normalize(text) || aliases.includes(normalize(text)))
  return find(subject.libelle) ?? find(subject.code)
}

export function isEPS(subject) {
  return referenceFor(subject)?.[0] === 'EPS'
}

export function isFrench(subject) {
  return referenceFor(subject)?.[0] === 'Français'
}

export function hoursByLevel(subject) {
  const row = referenceFor(subject)
  if (!row) return []
  const [name, , values, notes] = row
  const groups = new Map()
  columns.forEach((level, i) => {
    const hours = values[i]
    const label = notes?.[i] || (name === 'LV2' && hours === 2
      ? '2 h facultatives' : hours ? formatMinutes(hours * 60) : '—')
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label).push(level)
  })
  return [...groups]
}

export function suggest(subject, level) {
  const i = columns.indexOf(level)
  const row = referenceFor(subject)
  const hours = row?.[2][i] ?? 0
  const optional = row?.[0] === 'LV2' && hours === 2
  const note = row?.[3]?.[i] || (optional ? '2 h facultatives' : '')
  const science = ['Physique-Chimie', 'SVT'].includes(row?.[0])
  const scienceBlock = science && ['6e', '5e', '4e'].includes(level)
  const sessions = science ? note.split('+').map(text => {
    const [, hours, minutes] = text.match(/(\d+)(?:h(\d+))?/) ?? []
    return Number(hours) * 60 + Number(minutes ?? 0)
  }).filter(Boolean) : []
  return { minutes: optional ? 0 : hours * 60, quinzaine: note.includes('QZ') ? 120 : 0, note, optional, science, scienceBlock, sessions }
}

export function weeklyMinutes(rows) {
  return rows.reduce((sum, row) => sum + Number(row.minutes) + (row.quinzaine ?? 0) / 2, 0)
}

export function splitService(total, limit) {
  if (limit == null) return null
  const normal = Math.min(total, limit)
  return { normal, extra: total - normal }
}

export function formatMinutes(minutes) {
  return Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + String(minutes % 60).padStart(2, '0') : '')
}
