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
      return JSON.parse(localStorage.getItem('user'))
    } catch {
      return null
    }
  },

  isAuthenticated() {
    return !!localStorage.getItem('access_token')
  },
}
