import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

/* Supprime uniquement les clés d'authentification — ne touche pas aux préférences utilisateur */
const clearAuthStorage = () =>
  ['access_token', 'refresh_token', 'user'].forEach(k => localStorage.removeItem(k))

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

// ── Intercepteur requête : injecte le token ──────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Intercepteur réponse : gère l'expiration du token ─────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem('refresh_token')

      if (refresh) {
        try {
          const res = await axios.post(`${API_URL.replace('/api', '')}/api/auth/refresh/`, {
            refresh,
          })
          const newAccess = res.data.access
          localStorage.setItem('access_token', newAccess)
          original.headers['Authorization'] = `Bearer ${newAccess}`
          return api(original)
        } catch {
          clearAuthStorage()
          window.location.href = '/login'
        }
      } else {
        localStorage.clear()
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

export default api
