import test from 'node:test'
import assert from 'node:assert/strict'
import { classTables } from '../src/layout/matieres/classLevels.js'

const rows = [
  { niveau: 'TLE', serie: 'D', libelle: 'Groupe 10' },
  { niveau: 'TLE', serie: 'A', libelle: 'Est' },
  { niveau: 'TLE', serie: 'D', libelle: 'Groupe 2' },
  { niveau: '2NDE', serie: '', libelle: 'Ancienne classe' },
]

test('Les classes sans série restent visibles et chaque classe apparaît une fois', () => {
  const tables = classTables(rows, '')
  assert.equal(tables.length, 13)
  assert.equal(tables.flatMap(table => table.items).length, rows.length)
  assert.deepEqual(tables.find(table => table.key === '2NDE').items, [rows[3]])
})

test('Recherche par série et tri numérique des classes', () => {
  const tables = classTables(rows, 'tle d')
  assert.equal(tables.length, 1)
  assert.deepEqual(tables[0].items, [rows[2], rows[0]])
  assert.deepEqual(classTables(rows, 'Est')[0].items, [rows[1]])
  assert.deepEqual(classTables(rows, 'absente'), [])
})
