import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { authService } from '../services/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  /* true pendant la vérification initiale depuis localStorage */
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  /* Initialisation : lire l'utilisateur stocké au montage */
  useEffect(() => {
    const stored = authService.getCurrentUser()
    setUser(stored)
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    setLoading(true)
    setError(null)
    try {
      const u = await authService.login(email, password)
      setUser(u)
      return u
    } catch (err) {
      const msg = err.response?.data?.detail || 'auth.login_error'
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      error,
      login,
      logout,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'ADMIN',
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
