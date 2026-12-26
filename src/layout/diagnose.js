const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

export function diagnose(grid, id, availability) {
  const { horaires, seances, non_placees } = grid
  const starts = horaires.debut_cours.split(',').map(t => t.trim())
  const ends = horaires.fin_cours?.split(',').map(t => minutes(t.trim())) ?? starts.map(t => minutes(t) + 60)
  const slots = []
  for (const day of ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']) {
    if (day === availability.jour_libre) continue
    starts.forEach((time, index) => {
      const half = index < horaires.nombre_cours_matin ? 'matin' : 'apres_midi'
      if (day === 'mercredi' && half === 'apres_midi') return
      if (availability.disponibilites != null && !availability.disponibilites.some(
        d => d.jour === day && d.periode === half)) return
      const start = minutes(time)
      const end = ends[index]
      if (end > 1440) return
      const lessons = seances.filter(s => {
        if (s.jour !== day) return false
        const first = minutes(s.debut)
        const last = s.fin ? minutes(s.fin) : ends[starts.indexOf(s.debut) + s.duree - 1]
        return first < end && last > start
      })
      slots.push({ day, time, start, end, half, lessons })
    })
  }
  const own = s => s.enseignant_id === id
  const free = slots.filter(slot => !slot.lessons.some(own))
  const placed = seances.filter(own).reduce((n, s) =>
    n + (s.minutes ?? s.duree * 60) / (s.quinzaine ? 2 : 1), 0)
  const warnings = non_placees.filter(own)
  const missing = warnings.reduce((n, w) => n + w.heures * 60, 0)
  const classes = warnings.map(w => {
    const common = free.filter(slot => !slot.lessons.some(s => s.classe_id === w.classe_id))
    const doubles = common.filter((s, i) => {
      const next = common[i + 1]
      return next?.day === s.day && next.half === s.half && next.start === s.end
    })
    return { ...w, common, doubles }
  })
  return { placed, missing, classes, free: free.length, capacity: slots.length,
    hourly: slots.every(s => s.end - s.start === 60) }
}
