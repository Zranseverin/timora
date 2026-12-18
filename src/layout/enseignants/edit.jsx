import { TeacherForm } from './create'

export default function Edit({ teacher, ...props }) {
  return <TeacherForm {...props} teacher={teacher} title="Modifier l’enseignant" />
}
