import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'

import Login         from './pages/Login'
import Home          from './pages/Home'
import Demandes      from './pages/Demandes'
import Offres        from './pages/Offres'
import Marche        from './pages/Marche'
import Potentialites from './pages/Potentialites'
import NotFound      from './pages/NotFound'
import Localites from './pages/Localites'
import AdminPanel from './pages/AdminPanel'



export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />

        {/* Protégées */}
        <Route path="/" element={
          <ProtectedRoute><Home /></ProtectedRoute>
        } />
        <Route path="/demandes" element={
          <ProtectedRoute><Demandes /></ProtectedRoute>
        } />
        <Route path="/offres" element={
          <ProtectedRoute><Offres /></ProtectedRoute>
        } />
        <Route path="/marche" element={
          <ProtectedRoute><Marche /></ProtectedRoute>
        } />
        <Route path="/potentialites" element={
          <ProtectedRoute><Potentialites /></ProtectedRoute>
        } />
        <Route path="/localites" element={
          <ProtectedRoute><Localites /></ProtectedRoute>
        } />
        <Route path="/admin-panel" element={
          <ProtectedRoute adminOnly={true}><AdminPanel /></ProtectedRoute>
        } />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}
