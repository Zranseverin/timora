import test from 'node:test'
import assert from 'node:assert/strict'
import { columns, levelFor, subjects, suggest, splitService, weeklyMinutes } from '../src/layout/weeklyHours.js'

test('Seul le dépassement du service hebdomadaire est supplémentaire', () => {
  const limit = 18 * 60
  assert.deepEqual(splitService(960, limit), { normal: 960, extra: 0 })
  assert.deepEqual(splitService(limit, limit), { normal: limit, extra: 0 })
  const assigned = weeklyMinutes([{ minutes: 12 * 60 }, { minutes: 8 * 60 }])
  assert.deepEqual(splitService(assigned, limit), { normal: limit, extra: 120 })
  const total = weeklyMinutes([{ minutes: limit, quinzaine: 90 }])
  assert.deepEqual(splitService(total, limit), { normal: limit, extra: 45 })
  assert.equal(splitService(total, null), null)
})

test('Répartition PC et SVT de la 3e à la terminale', () => {
  const sessions = libelle => columns.slice(3).map(level => suggest({ libelle }, level).sessions)
  assert.deepEqual(sessions('PC'), [[120], [120, 120], [60, 120, 120], [60, 120], [60, 120],
    [60, 150, 120], [60, 120, 120], [], [], [120, 120, 120], [60, 120, 120]])
  assert.deepEqual(sessions('SVT'), [[120], [120], [120], [60, 120], [60, 120],
    [120], [60, 120], [120], [120], [120], [60, 60, 180]])
})

test('Sciences de la 6e à la 4e : deux séances de 90 minutes', () => {
  for (const level of ['6e', '5e', '4e']) {
    for (const libelle of ['Physique-Chimie', 'S.V.T.']) {
      const preset = suggest({ libelle }, level)
      assert.equal(preset.scienceBlock, true)
      assert.equal(preset.minutes, 90)
      assert.equal(preset.quinzaine, 0)
    }
  }
  assert.equal(suggest({ libelle: 'SVT' }, '3e').scienceBlock, false)
})

test('Totaux du tableau avec LV2 facultative et cours à la quinzaine', () => {
  const totals = columns.map(level => subjects.reduce((sum, [libelle]) => {
    const row = suggest({ libelle }, level)
    return sum + (row.optional ? 120 : row.minutes) / 60 + row.quinzaine / 120
  }, 0))
  assert.deepEqual(totals, [22, 22, 27, 29, 26, 29, 28, 27, 30.5, 30, 32, 31, 33, 33])
})

test('Séries et options', () => {
  assert.equal(levelFor({ niveau: '2NDE', serie: 'C', libelle: 'Est' }), '2nde C')
  assert.equal(levelFor({ niveau: '1ERE', serie: 'D', libelle: 'Groupe A' }), '1re D')
  assert.equal(levelFor({ niveau: 'TLE', serie: 'A', libelle: 'TLE A2' }), 'Tle A2')
  assert.equal(levelFor({ niveau: 'TLE', libelle: 'Terminale A2' }), 'Tle A2')
  assert.equal(levelFor({ niveau: '1ERE', libelle: '1ère A' }), '')
  assert.equal(suggest({ libelle: 'Maths' }, '1re A2').minutes, 180)
  assert.equal(suggest({ libelle: 'Espagnol' }, 'Tle D').minutes, 0)
  assert.equal(suggest({ libelle: 'S.V.T.' }, '1re A1').quinzaine, 120)
})
