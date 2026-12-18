import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../src/layout/schedule.js'

const teacher = {
  name: 'A', hours: 10, groups: ['A', 'B'], subjects: ['EPS', 'SVT'],
  status: 'Vacataire', unavailable: [0, 3], off: 'Vendredi', double: true,
}
const settings = {
  periods: '08:00,09:00,10:00,11:00,14:00,15:00', morning: 3, classes: 'A,B',
  staff: [teacher, { ...teacher, name: 'B', status: 'Titulaire' }],
}

test('weekly hours, availability, subjects and exclusive slots', () => {
  const { lessons, warnings } = generate(settings)
  assert.deepEqual(warnings, [])
  const occupied = new Set()
  for (const l of lessons) {
    assert.notEqual(l.day, 4)
    if (l.duration === 2) assert.ok([0, 1, 4].includes(l.period))
    for (let p = l.period; p < l.period + l.duration; p++) {
      if (!l.index) assert.ok(!teacher.unavailable.includes(l.day * 2 + Number(p >= 3)))
      if (l.day === 2) assert.ok(p < settings.morning)
      for (const resource of [l.index, l.group]) {
        const key = [resource, l.day, p].join('-')
        assert.ok(!occupied.has(key))
        occupied.add(key)
      }
    }
  }
  for (const t of settings.staff) {
    const own = lessons.filter(l => l.name === t.name)
    assert.equal(own.reduce((sum, l) => sum + l.duration, 0), t.hours)
    assert.deepEqual(new Set(own.map(l => l.subject)), new Set(t.subjects))
  }
})

test('unavailable teacher produces a warning and no lessons', () => {
  const result = generate({ ...settings, staff: [{ ...teacher, unavailable: Array.from({ length: 10 }, (_, i) => i) }] })
  assert.equal(result.lessons.length, 0)
  assert.match(result.warnings[0], /10 h/)
})

test('overlapping periods and duplicate classes are rejected', () => {
  assert.throws(() => generate({ ...settings, periods: '08:00,08:30,10:00' }))
  assert.throws(() => generate({ ...settings, classes: 'A,A' }))
})
