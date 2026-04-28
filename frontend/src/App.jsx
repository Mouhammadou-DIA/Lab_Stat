import { Routes, Route, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(160deg, #0C1D3A 0%, #0F2649 60%, #0C1D3A 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 0,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Motif de fond */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', top: '20%', right: '15%',
          width: 400, height: 400,
          background: 'radial-gradient(circle, rgba(249,115,22,0.1) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        {/* Logo animé */}
        <div style={{
          width: 72, height: 72, borderRadius: 18,
          background: 'rgba(255,255,255,0.09)',
          border: '1px solid rgba(255,255,255,0.14)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 24,
          animation: 'pulse 2s ease-in-out infinite',
          position: 'relative', zIndex: 1,
        }}>
          <img src="/logo.png" alt="3FPT" width={46} height={46} style={{ objectFit: 'contain' }} />
        </div>

        <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: '#FFFFFF', marginBottom: 8, position: 'relative', zIndex: 1 }}>
          3FPT
        </div>
        <div style={{ fontSize: 12, color: '#FCA171', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 32, position: 'relative', zIndex: 1 }}>
          {t('app.loading_platform')}
        </div>

        {/* Barre de progression */}
        <div style={{
          width: 180, height: 3,
          background: 'rgba(255,255,255,0.1)',
          borderRadius: 2, overflow: 'hidden',
          position: 'relative', zIndex: 1,
        }}>
          <div style={{
            height: '100%', width: '40%',
            background: 'linear-gradient(90deg, #C04A12, #FCA171)',
            borderRadius: 2,
            animation: 'loadbar 1.5s ease-in-out infinite',
          }} />
        </div>

        <style>{`
          @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.7;transform:scale(0.97)} }
          @keyframes loadbar { 0%{transform:translateX(-200%)} 100%{transform:translateX(600%)} }
        `}</style>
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
