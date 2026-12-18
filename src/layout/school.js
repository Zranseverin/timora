import { useEffect, useState } from 'react'
import api from '../services/apiService'

export function message(error) {
  if (error.data && typeof error.data === 'object') {
    return Object.entries(error.data).map(([key, value]) =>
      (key === 'detail' ? '' : key + ' — ') + (typeof value === 'object' && !Array.isArray(value)
        ? JSON.stringify(value) : String(value))).join(' · ') || error.message
  }
  return error.message
}

export function useResource(path) {
  const [result, set] = useState({})
  const [version, refresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    api.get(path, { signal }).then(data => {
      if (!signal.aborted) set({ path, version, data })
    }).catch(error => {
      if (!signal.aborted) set({ path, version, error })
    })
    return () => controller.abort()
  }, [path, version])
  const current = result.path === path && result.version === version
  return {
    ...(current ? result : {}), loading: !current, retry: () => refresh(n => n + 1),
    update: data => set({ path, version, data }),
  }
}

export function teacherRow(item) {
  return {
    ...item, name: item.name_compet, role: 'Enseignant',
    status: item.is_active ? 'Actif' : 'Inactif',
    teacherStatus: item.statut === 'titulaire' ? 'Titulaire' : 'Vacataire',
    subjects: item.matieres_ids ?? (item.matiere_id ? [item.matiere_id] : []),
  }
}
