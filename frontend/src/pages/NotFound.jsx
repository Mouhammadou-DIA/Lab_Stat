import React from 'react'
import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-8xl font-bold text-neutral-200 font-mono">404</p>
        <h1 className="text-2xl font-semibold text-neutral-800 mt-4 mb-2">Page introuvable</h1>
        <p className="text-neutral-500 mb-8">La page que vous cherchez n'existe pas.</p>
        <Link to="/" className="btn-primary">
          <Home size={16} /> Retour à l'accueil
        </Link>
      </div>
    </div>
  )
}
