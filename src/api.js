const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const API_BASE_URL = (configuredBaseUrl || (import.meta.env.DEV ? 'http://127.0.0.1:4000' : '')).replace(/\/+$/, '')
const TOKEN_KEY = 'northstar_access_token'

function queryString(values = {}) {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export async function apiRequest(path, { method = 'GET', body, auth = true, signal } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError('VITE_API_BASE_URL is not configured.', 0)
  }

  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = sessionStorage.getItem(TOKEN_KEY)
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the API. Check the backend and VITE_API_BASE_URL.', 0)
  }

  const payload = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && auth) window.dispatchEvent(new Event('api:unauthorized'))
    throw new ApiError(payload?.error || `Request failed (${response.status})`, response.status, payload)
  }
  return payload
}

export const authApi = {
  login: (data) => apiRequest('/api/auth/login', { method: 'POST', body: data, auth: false }),
  me: () => apiRequest('/api/auth/me'),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
}

export const dashboardApi = {
  summary: (filters, options) => apiRequest(`/api/dashboard/summary${queryString(filters)}`, options),
  activity: (filters, options) => apiRequest(`/api/activity${queryString(filters)}`, options),
}

export const adminApi = {
  workspaces: () => apiRequest('/api/workspaces'),
  createWorkspace: (data) => apiRequest('/api/workspaces', { method: 'POST', body: data }),
  createUser: (data) => apiRequest('/api/users', { method: 'POST', body: data }),
}

function resourceApi(resource) {
  return {
    list: (filters, options) => apiRequest(`/api/${resource}${queryString(filters)}`, options),
    get: (id, options) => apiRequest(`/api/${resource}/${encodeURIComponent(id)}`, options),
    create: (data) => apiRequest(`/api/${resource}`, { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/api/${resource}/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: (id) => apiRequest(`/api/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  }
}

export const customersApi = resourceApi('customers')
export const projectsApi = resourceApi('projects')
export const invoicesApi = resourceApi('invoices')
