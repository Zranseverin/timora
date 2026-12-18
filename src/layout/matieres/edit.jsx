import { SubjectForm } from './create'

export default function Edit(props) {
  return <SubjectForm {...props} title={(props.item.remove ? 'Supprimer la ' : 'Modifier la ') + props.label} />
}
