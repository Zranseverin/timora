import { message } from './school'

export default function ResourceState({ resource }) {
  if (resource.loading) return <p role="status">Chargement…</p>
  if (resource.error) return <div role="alert">{message(resource.error)} <button className="action" onClick={resource.retry}>Réessayer</button></div>
  return null
}
