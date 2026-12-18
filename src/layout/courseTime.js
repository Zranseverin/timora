export function defaultEnd(start) {
  if (!start) return ''
  const [hour, minute] = start.split(':')
  return Number(hour) === 23 ? '23:59' : String(Number(hour) + 1).padStart(2, '0') + ':' + minute
}

export function courseRange(start, ends) {
  const time = start.trim().slice(0, 5)
  return time.replace(':', 'h') + ' - ' + (ends[time] ?? defaultEnd(time)).replace(':', 'h')
}

const key = account => 'timora.courseEnds.' + (account.etablissement?.id ?? 'user-' + account.id)

export function readEnds(account, hours) {
  if (hours?.fin_cours) {
    const finish = hours.fin_cours.split(',').map(t => t.trim())
    return Object.fromEntries(hours.debut_cours.split(',').map((t, i) => [t.trim(), finish[i]]))
  }
  // Import legacy browser-only times until the first save on the server.
  try {
    return JSON.parse(localStorage.getItem(key(account))) ?? {}
  } catch { return {} }
}

export function sciencePeriods(hours) {
  const minutes = time => {
    const [h, m] = time.trim().split(':').map(Number)
    return h * 60 + m
  }
  const starts = hours.debut_cours.split(',').map(minutes)
  const ends = hours.fin_cours?.split(',').map(minutes) ?? starts.map(t => t + 60)
  const periods = new Set()
  let first = 0
  starts.forEach((start, i) => {
    if (i === hours.nombre_cours_matin || start !== ends[i - 1]) first = start
    if (ends[i] <= 1440 && ends[i] - first >= 180) {
      periods.add(i < hours.nombre_cours_matin ? 'matin' : 'apres_midi')
    }
  })
  return [...periods]
}
