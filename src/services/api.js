import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('codebToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('codebToken')
      localStorage.removeItem('codebUser')
      if (window.location.pathname !== '/login') window.location.replace('/login')
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error) {
  if (!error.response) return 'Unable to connect to the server. Please try again.'

  const data = error.response.data
  if (typeof data === 'string' && data.trim()) return data
  if (data?.errors && typeof data.errors === 'object') {
    const details = Object.values(data.errors).filter(Boolean).join(' ')
    if (details) return data.message && data.message !== 'Validation failed' ? `${data.message} ${details}` : details
  }

  return data?.message || 'Something went wrong. Please try again.'
}

export default api
