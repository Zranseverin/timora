import test from 'node:test'
import assert from 'node:assert/strict'
import { diagnose } from '../src/layout/diagnose.js'

const grid = {
  horaires: { debut_cours: '08:00, 09:00, 14:00', nombre_cours_matin: 2 },
  seances: [
    { jour: 'lundi', debut: '08:00', duree: 1, enseignant_id: 4, classe_id: 2 },
    { jour: 'lundi', debut: '09:00', duree: 1, enseignant_id: 5, classe_id: 1 },
  ],
  non_placees: [{ enseignant_id: 4, classe_id: 1, heures: 2 }],
}
test('Conflit de classe pendant le seul créneau libre', () => {
  const r = diagnose(grid, 4, { disponibilites: [{ jour: 'lundi', periode: 'matin' }] })
  assert.equal(r.placed, 60)
  assert.equal(r.missing, 120)
  assert.equal(r.free, 1)
  assert.equal(r.classes[0].common.length, 0)
})
test('Jour libre, mercredi et blocs consécutifs', () => {
  const r = diagnose(grid, 4, { jour_libre: 'lundi' })
  assert.equal(r.capacity, 11)
  assert.equal(r.classes[0].doubles.length, 4)
  assert.equal(diagnose(grid, 4, { disponibilites: [] }).free, 0)
})
