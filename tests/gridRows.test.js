import test from 'node:test'
import assert from 'node:assert/strict'
import { gridRows } from '../src/layout/gridRows.js'

test('Pause de midi automatique sans doublon', () => {
  const rows = gridRows(['11:10', '14:00'], { '11:10': '12:05' }, 1, [], [],
    [{ debut: '12:05', fin: '14:00' }])
  assert.deepEqual(rows.filter(r => r.pause), [{ time: '12:05', end: '14:00', pause: 'Pause de midi' }])
  assert.equal(gridRows(['11:00'], {}, 1, [], []).length, 1)
  assert.equal(gridRows(['11:00', '12:00'], {}, 1, [], []).length, 2)
})

test('En 3e, deux séances de deux heures restent distinctes même si elles se suivent', () => {
  const lessons = [
    { jour: 'lundi', classe_id: 1, matiere: 'PC', debut: '07:00', fin: '09:00', duree: 2, jumelee: false },
    { jour: 'lundi', classe_id: 1, matiere: 'SVT', debut: '09:00', fin: '11:00', duree: 2, jumelee: false },
  ]
  const rows = gridRows(['07:00', '08:00', '09:00', '10:00'], {}, 4, lessons, ['lundi'])
  assert.equal(rows[0].cells.lundi.entries[0].lesson.matiere, 'PC')
  assert.equal(rows[2].cells.lundi.entries[0].lesson.matiere, 'SVT')
})

test('La récréation occupe sa propre ligne sans décaler les cours', () => {
  const rows = gridRows(['09:00', '10:15', '14:00', '15:15'], {}, 2,
    [{ jour: 'lundi', debut: '10:15', duree: 1 }], ['lundi'],
    [{ debut: '10:00', fin: '10:15' }, { debut: '15:00', fin: '15:15' }])
  assert.deepEqual(rows.filter(r => r.pause).map(r => r.time), ['10:00', '11:15', '15:00'])
  assert.equal(rows[2].cells.lundi.entries[0].start, '10:15')
  assert.equal(rows[4].activitySpan, 1)
  assert.equal(rows[6].activitySpan, 1)
})

test('Les deux sciences partagent une seule cellule de trois heures sans coupure', () => {
  const times = ['07:05', '08:05', '09:05', '10:00']
  const ends = { '07:05': '08:05', '08:05': '09:05', '09:05': '10:00', '10:00': '10:15' }
  const lessons = [
    { jour: 'jeudi', matiere: 'PC', debut: '07:05', fin: '08:35', duree: 2 },
    { jour: 'jeudi', matiere: 'SVT', debut: '08:35', fin: '10:05', duree: 3 },
    { jour: 'vendredi', matiere: 'Maths', debut: '08:05', duree: 1 },
    { jour: 'lundi', matiere: 'Espagnol', debut: '10:00', duree: 1 },
  ]
  const rows = gridRows(times, ends, 4, lessons, ['lundi', 'jeudi', 'vendredi'])
  assert.deepEqual(rows.filter(r => r.labelSpan).map(r => r.time), times)
  const spanish = rows.find(r => r.cells.lundi)
  assert.equal(spanish.labelSpan, 2)
  assert.equal(spanish.cells.lundi.entries[0].end, '10:15')
  const cells = rows.map(row => row.cells.jeudi).filter(Boolean)
  assert.equal(cells.length, 1)
  const pair = cells[0].entries[0].lesson.pair
  assert.deepEqual(pair.map(s => s.matiere), ['PC', 'SVT'])
  assert.equal(pair[0].fin, pair[1].debut)
  assert.equal(rows[cells[0].first].time, '07:05')
  assert.equal(rows[cells[0].until].end, '10:05')
  assert.ok(!rows.some(r => r.time === '08:35'))
  assert.equal(rows.filter(row => row.cells.vendredi).length, 1)
})

test('Deux classes simultanées restent visibles une fois chacune', () => {
  const lessons = [1, 2].map(classe_id => ({ jour: 'lundi', classe_id, debut: '08:00', duree: classe_id }))
  const rows = gridRows(['08:00', '09:00'], {}, 2, lessons, ['lundi'])
  assert.equal(rows[0].cells.lundi.entries.length, 2)
  assert.equal(rows[1].cells.lundi, null)
})

test('EPS en une seule cellule de 10h15 à 12h05, en une ou deux séances', () => {
  const eps = { matiere: 'EPS', classe_id: 1, enseignant_id: 7, jour: 'mardi', debut: '10:15', duree: 1 }
  for (const lessons of [[{ ...eps, duree: 2 }], [eps, { ...eps, debut: '11:10' }]]) {
    const rows = gridRows(['10:15', '11:10'], { '10:15': '11:10', '11:10': '12:05' }, 2, lessons, ['mardi'])
    const cell = rows[0].cells.mardi
    assert.equal(cell.entries.length, 1)
    assert.equal(cell.entries[0].end, '12:05')
    assert.equal(cell.until - cell.first + 1, 2)
    assert.equal(rows[1].cells.mardi, null)
  }
})

test('Ne pas fusionner entre deux demi-journées, enseignants, classes ou fréquences', () => {
  const s = { matiere: 'EPS', classe_id: 1, enseignant_id: 7, jour: 'mardi', debut: '08:00', duree: 1 }
  for (const change of [{}, { enseignant_id: 2 }, { classe_id: 3 }, { quinzaine: true }]) {
    const rows = gridRows(['08:00', '09:00'], {}, Object.keys(change).length ? 2 : 1,
      [s, { ...s, debut: '09:00', ...change }], ['mardi'])
    assert.ok(rows[1].cells.mardi)
  }
})
