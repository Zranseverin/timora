import { dailyBreaks, defaultEnd } from './courseTime.js'

// Older grids have exact end times only for the paired science lessons.
function joinScienceLessons(lessons) {
  const used = new Set()
  const result = []
  const ordered = [...lessons].sort((a, b) => a.debut.localeCompare(b.debut))
  for (const first of ordered) {
    if (used.has(first)) continue
    const next = first.fin && first.jumelee !== false && ordered.find(s => !used.has(s) && s.fin && s.jumelee !== false &&
      first.classe_id === s.classe_id && first.jour === s.jour &&
      first.fin === s.debut && first.quinzaine === s.quinzaine && first.matiere !== s.matiere)
    if (!next) {
      result.push(first)
      continue
    }
    used.add(next)
    result.push({ ...first, fin: next.fin, pair: [first, next] })
  }
  return result
}

export function gridRows(times, ends, morning, lessons, days, pauses = []) {
  lessons = joinScienceLessons(lessons)
  const cuts = [...new Set(lessons.filter(s => s.fin).flatMap(s => [s.debut, s.fin]))].sort()
  const rows = times.flatMap((start, i) => {
    const end = ends[start] ?? defaultEnd(start)
    const points = [start, ...cuts.filter(t => start < t && t < end), end]
    return points.slice(0, -1).map((time, j) => ({
      // A mid-period change on one day must not split the shared time label.
      labelSpan: j === 0 ? points.length - 1 : 0,
      time, end: points[j + 1], period: i, afterBreak: i === morning && j === 0, cells: {},
    }))
  })
  for (const day of days) {
    const entries = lessons.filter(s => s.jour.toLowerCase() === day).map(lesson => {
      const start = lesson.debut.slice(0, 5)
      const last = times[times.indexOf(start) + lesson.duree - 1]
      const end = lesson.fin ?? (last && (ends[last] ?? defaultEnd(last)))
      const first = rows.findIndex(row => row.time === start)
      const until = rows.findLastIndex(row => row.time < end && row.end > start)
      return { lesson, start, end, first, until }
    }).filter(e => e.first >= 0 && e.until >= e.first).sort((a, b) => a.first - b.first)
    // Merge consecutive periods before grouping simultaneous classes.
    const merged = []
    const previous = new Map()
    for (const entry of entries) {
      const s = entry.lesson
      const key = JSON.stringify([s.classe_id ?? s.classe, s.enseignant_id ?? s.enseignant,
        s.matiere, Boolean(s.quinzaine)])
      const last = previous.get(key)
      if (s.matiere && !s.pair && last && !last.lesson.pair &&
          last.end === entry.start && last.until + 1 === entry.first &&
          !rows[entry.first].afterBreak && !pauses.some(p => p.debut === entry.start)) {
        last.until = entry.until
        last.end = entry.end
      } else {
        merged.push(entry)
        previous.set(key, entry)
      }
    }
    // In the school-wide view simultaneous classes share a cell, each with its own times.
    let block
    for (const entry of merged) {
      if (!block || entry.first > block.until) {
        block = { first: entry.first, until: entry.until, entries: [] }
        rows[block.first].cells[day] = block
      }
      block.entries.push(entry)
      block.until = Math.max(block.until, entry.until)
      for (let i = block.first + 1; i <= block.until; i++) rows[i].cells[day] = null
    }
  }
  // Insert breaks after matching lessons, so they never count as teaching periods.
  const display = [...rows, ...dailyBreaks(times, ends, morning, pauses).map(({ debut, fin, label }) => ({ time: debut, end: fin, pause: label }))]
    .sort((a, b) => a.time.localeCompare(b.time))
  let activities
  for (const row of display) {
    if (row.pause || row.period < morning) activities = null
    else {
      activities ??= row
      activities.activitySpan = (activities.activitySpan ?? 0) + 1
    }
  }
  return display
}
