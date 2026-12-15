import { readSession } from '../auth/session.js'

const base = import.meta.env.VITE_API_URL.replace(/\/+$/, '')

async function request(method, path, data, { auth = true, headers, ...options } = {}) {
  const requestHeaders = new Headers(headers)
  if (auth) {
    const session = readSession()
    if (session) requestHeaders.set('Authorization', 'Bearer ' + session.token)
  }

  let body = data
  if (data !== undefined && !(data instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json')
    body = JSON.stringify(data)
  }

  const response = await fetch(base + '/' + path.replace(/^\/+/, ''), {
    ...options, method, headers: requestHeaders, body,
  })
  const text = await response.text()
  let result = text || null
  if (text && response.headers.get('content-type')?.includes('json')) {
    try {
      result = JSON.parse(text)
    } catch (error) {
      if (response.ok) throw error
    }
  }
  if (!response.ok) {
    const error = new Error(result?.detail || result?.message || 'Erreur HTTP ' + response.status)
    error.status = response.status
    error.data = result
    throw error
  }
  return result
}

const apiService = {
  get: (path, options) => request('GET', path, undefined, options),
  post: (path, data, options) => request('POST', path, data, options),
  put: (path, data, options) => request('PUT', path, data, options),
  patch: (path, data, options) => request('PATCH', path, data, options),
  delete: (path, options) => request('DELETE', path, undefined, options),
}

export default apiService
