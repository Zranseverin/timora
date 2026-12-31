export default function SubjectAssignment({ teacher, catalog, onEdit }) {
  const subjects = teacher.subjects.map(id => catalog.get(id) ?? '#' + id).join(', ')
  const action = subjects ? 'Modifier les matières' : 'Affecter des matières'
  return <button className="subject-edit" title={action} aria-haspopup="dialog"
    aria-label={action + ' pour ' + teacher.name + (subjects ? ' — ' + subjects : '')}
    onClick={() => onEdit(teacher)}>
    {subjects || action}
  </button>
}
