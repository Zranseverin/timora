export const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']
export const splitList = value => value.split(',').map(v => v.trim()).filter(Boolean)

export function generate({ periods, classes, morning, staff }) {
  const times = splitList(periods)
  const groups = splitList(classes)
  const minutes = times.map(t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)))
  if (!times.length || times.some((t, i) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ||
    minutes[i] - minutes[i - 1] < 60)) {
    throw new Error('Indiquez des horaires au format HH:MM, espacés d’au moins une heure et dans l’ordre.')
  }
  if (!Number.isInteger(+morning) || +morning < 1 || +morning > times.length) {
    throw new Error('Vérifiez le nombre de cours du matin.')
  }
  if (!groups.length || new Set(groups).size !== groups.length) throw new Error('Indiquez des classes distinctes.')
  if (!staff.length) throw new Error('Ajoutez au moins un enseignant.')
  const lessons = []
  const warnings = []
  const slots = days.flatMap((_, day) => times.map((_, period) => ({ day, period })))
    .filter(({ day, period }) => days[day] !== 'Mercredi' || period < morning)
  const occupied = new Set()
  const busy = (id, day, period) => JSON.stringify([id, day, period])
  const names = new Set()
  const jobs = staff.map((teacher, index) => {
    const { name, subjects, hours, off, status, unavailable } = teacher
    const selected = groups.filter(c => teacher.groups.includes(c))
    if (!name.trim() || names.has(name.trim().toLowerCase())) throw new Error('Chaque enseignant doit avoir un nom distinct.')
    names.add(name.trim().toLowerCase())
    if (!selected.length || !subjects.length || !Number.isInteger(+hours) || +hours < 1 || +hours > 120) {
      throw new Error(name + ' doit avoir une classe, une matière et entre 1 et 120 heures par semaine.')
    }
    const available = slots.filter(({ day, period }) => off !== days[day] &&
      (status !== 'Vacataire' || !unavailable.includes(day * 2 + Number(period >= morning))))
    return { teacher, index, selected, available }
  })
  // Place the teachers with the least flexibility first.
  jobs.sort((a, b) => (a.available.length - a.teacher.hours) - (b.available.length - b.teacher.hours))
  for (const { teacher, index, selected, available } of jobs) {
    const { subjects, hours, double, name } = teacher
    const loads = days.map(() => 0)
    const free = (group, d, p) => !occupied.has(busy(index, d, p)) && !occupied.has(busy(group, d, p))
    let missing = 0
    for (let i = 0; i < selected.length; i++) {
      const group = selected[(i + index) % selected.length]
      const daily = days.map(() => 0)
      let remaining = Math.floor(hours / selected.length) + Number(i < hours % selected.length)
      if (!remaining) warnings.push(name + ' · ' + group + ' : volume horaire insuffisant.')
      let session = i
      while (remaining) {
        const options = available.filter(({ day, period }) => free(group, day, period))
        if (!options.length) { missing += remaining; break }
        const pairs = double && remaining >= 2 ? options.filter(({ day, period }) =>
          period + 1 !== +morning && minutes[period + 1] - minutes[period] === 60 &&
          free(group, day, period + 1)) : []
        const score = slot => daily[slot.day] * 100 + loads[slot.day] * 2 + slot.period
        const { day, period } = (pairs.length ? pairs : options).sort((a, b) => score(a) - score(b))[0]
        const duration = pairs.length ? 2 : 1
        const subject = subjects[session++ % subjects.length]
        lessons.push({ index, group, day, period, duration, subject, name })
        for (let p = period; p < period + duration; p++) {
          occupied.add(busy(index, day, p))
          occupied.add(busy(group, day, p))
        }
        remaining -= duration
        loads[day] += duration
        daily[day] += duration
      }
    }
    if (missing) warnings.push(name + ' · ' + missing + ' h non placées. Vérifiez les disponibilités et les créneaux.')
  }
  return { lessons, warnings, times, groups }
}
