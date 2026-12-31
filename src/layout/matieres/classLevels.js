export const classLevels = {
  '6EME': '6e', '5EME': '5e', '4EME': '4e', '3EME': '3e',
  '2NDE A': '2nde A', '2NDE C': '2nde C',
  '1ERE A': '1re A', '1ERE C': '1re C', '1ERE D': '1re D',
  'TLE A': 'Tle A', 'TLE C': 'Tle C', 'TLE D': 'Tle D',
}

const order = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

export function classKey({ niveau, serie }) {
  return serie ? niveau + ' ' + serie : niveau
}

export function classTables(rows, query) {
  const groups = new Map(Object.entries(classLevels).map(([key, label]) =>
    [key, { key, label, items: [] }]))
  const term = query.trim().toLowerCase()
  for (const item of rows) {
    const key = classKey(item)
    if (!groups.has(key)) {
      groups.set(key, { key, label: key + ' · Série à préciser', items: [] })
    }
    const group = groups.get(key)
    if ([item.libelle, key, group.label].some(value => value.toLowerCase().includes(term))) {
      group.items.push(item)
    }
  }
  return [...groups.values()].filter(group => {
    group.items.sort((a, b) => order.compare(a.libelle, b.libelle))
    return !term || group.items.length
  })
}
