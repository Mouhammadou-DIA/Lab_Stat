import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

import Login       from './pages/Login'
import Home        from './pages/Home'
import Territoire  from './pages/Territoire'
import Matching    from './pages/Matching'
import AdminPanel  from './pages/AdminPanel'
import NotFound    from './pages/NotFound'
import Layout      from './components/layout/Layout'
import ProtectedRoute from './components/ProtectedRoute'

export default function App() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 20 }}>
        <img src="/logo.png" alt="" width={56} height={56} style={{ animation: 'pulse 1.5s infinite' }} />
        <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 16, color: '#64748b' }}>Chargement…</div>
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.55} }`}</style>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/"            element={<Home />} />
        <Route path="/territoire"  element={<Territoire />} />
        <Route path="/matching"    element={<Matching />} />
        <Route path="/admin-panel" element={
          <ProtectedRoute adminOnly>
            <AdminPanel />
          </ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
