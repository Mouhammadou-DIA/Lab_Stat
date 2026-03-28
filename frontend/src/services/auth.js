import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000'

export const authService = {
  async login(email, password) {
    const res = await axios.post(`${BASE_URL}/api/auth/login/`, { email, password })
    const { access, refresh, user } = res.data
    localStorage.setItem('access_token',  access)
    localStorage.setItem('refresh_token', refresh)
    localStorage.setItem('user',          JSON.stringify(user))
    return user
  },

  logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem('user')
      if (!raw) return null
      const user = JSON.parse(raw)
      /* Valider que le rôle est une valeur connue pour éviter l'escalade de privilèges côté client */
      const KNOWN_ROLES = ['ADMIN', 'ANALYSTE']
      if (!user || typeof user !== 'object') return null
      if (user.role && !KNOWN_ROLES.includes(user.role)) {
        this.logout()
        return null
      }
      return user
    } catch {
      return null
    }
  },

  isAuthenticated() {
    return !!localStorage.getItem('access_token')
  },
}
