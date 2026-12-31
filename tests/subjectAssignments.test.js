import test from 'node:test'
import assert from 'node:assert/strict'
import { replaceSubject, subjectRows } from '../src/layout/subjectAssignments.js'
import { weeklyMinutes } from '../src/layout/weeklyHours.js'

const english = { matiere_id: 1, classe_id: 10, minutes: 180, quinzaine: 0 }
const edhc = { matiere_id: 2, classe_id: 20, minutes: 60, quinzaine: 0 }

test('Enregistrer deux matières successivement conserve les classes propres à chacune', () => {
  const first = replaceSubject({}, 1, [english])
  assert.deepEqual(subjectRows(first, 2), [])
  const second = replaceSubject(first, 2, [edhc])
  assert.deepEqual(second.classes_ids, [10, 20])
  assert.deepEqual(subjectRows(second, 1), [english])
  assert.deepEqual(subjectRows(second, 2), [edhc])
  assert.equal(weeklyMinutes(second.volumes), 240)
})

test('Une même classe peut avoir deux matières et être retirée de la première seulement', () => {
  const shared = { ...edhc, classe_id: 10 }
  const both = replaceSubject({ volumes: [english, edhc] }, 2, [shared])
  assert.deepEqual(both.classes_ids, [10])
  const remaining = replaceSubject(both, 1, [])
  assert.deepEqual(remaining, { classes_ids: [10], volumes: [shared] })
  assert.deepEqual(replaceSubject(remaining, 2, []), { classes_ids: [], volumes: [], heures_hebdomadaires: 0 })
})
