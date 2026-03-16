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
      <div style={{ minHeight: '100vh', background: '#0f1623', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 20 }}>
        <div style={{ width: 44, height: 44, background: '#e8a020', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: '#000', animation: 'pulse 1.5s infinite' }}>
          SN
        </div>
        <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 16, color: '#6b7a99' }}>Chargement…</div>
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>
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
