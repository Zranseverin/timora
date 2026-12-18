export default function SubjectAssignment({ teacher, catalog, onEdit }) {
  return <>
    <div className="flex flex-wrap gap-1">
      {teacher.subjects.map(id => <span key={id} className="subject-chip">{catalog.get(id) ?? '#' + id}</span>)}
    </div>
    <button className="subject-edit" onClick={() => onEdit(teacher)}>
      {teacher.subjects.length ? 'Modifier les matières' : 'Affecter des matières'}
    </button>
  </>
}
