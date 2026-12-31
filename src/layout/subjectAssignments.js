export function subjectRows(assignment, subjectId) {
  return (assignment.volumes ?? []).filter(row => row.matiere_id === subjectId)
}

export function replaceSubject(assignment, subjectId, rows) {
  const volumes = [
    ...(assignment.volumes ?? []).filter(row => row.matiere_id !== subjectId),
    ...rows,
  ]
  return {
    classes_ids: [...new Set(volumes.map(row => row.classe_id))],
    volumes,
    ...(!volumes.length && { heures_hebdomadaires: 0 }),
  }
}
