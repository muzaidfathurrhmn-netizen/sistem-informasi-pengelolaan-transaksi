const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'

export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('arus_token')

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const result = await response.json()

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Terjadi kesalahan pada server.')
  }

  return result.data
}

export const loginApi = async (email, password) => {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}