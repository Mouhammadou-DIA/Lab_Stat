import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Globe } from 'lucide-react'

export default function Login() {
  const { t, i18n } = useTranslation()
  const { login, loading } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)
  const [error,    setError]    = useState(null)

  const from = location.state?.from?.pathname || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch {
      setError(t('auth.login_error'))
    }
  }

  const toggleLang = () => {
    const next = i18n.language === 'fr' ? 'en' : 'fr'
    i18n.changeLanguage(next)
    localStorage.setItem('lang', next)
  }

  return (
    <div className="min-h-screen bg-neutral-900 flex">
      {/* Panneau gauche — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-primary-700 p-12">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="3FPT" className="w-10 h-10 object-contain" />
          <span className="text-white font-bold text-lg">3FPT</span>
        </div>

        <div>
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Plateforme<br />Décisionnelle
          </h1>
          <p className="text-primary-200 text-lg leading-relaxed">
            Analyse et visualisation des données de la formation professionnelle au Sénégal.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4">
            {[
              { label: 'Demandes', value: '188 023' },
              { label: 'Offres',   value: '1 583'   },
              { label: 'Communes', value: '558'      },
              { label: 'Domaines', value: '28'       },
            ].map((item) => (
              <div key={item.label} className="bg-primary-600 rounded-lg p-4">
                <p className="text-2xl font-bold text-white font-mono">{item.value}</p>
                <p className="text-primary-200 text-sm mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-primary-300 text-sm">
          © {new Date().getFullYear()} 3FPT — Fonds de Financement de la Formation Professionnelle et Technique
        </p>
      </div>

      {/* Panneau droit — formulaire */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white">
        {/* Lang toggle */}
        <div className="absolute top-6 right-6">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
                       text-neutral-600 border border-neutral-200 rounded-md hover:bg-neutral-50"
          >
            <Globe size={13} />
            {i18n.language === 'fr' ? 'EN' : 'FR'}
          </button>
        </div>

        <div className="w-full max-w-sm">
          {/* Logo mobile */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <img src="/logo.png" alt="3FPT" className="w-8 h-8 object-contain" />
            <span className="font-bold text-neutral-900">3FPT</span>
          </div>

          <h2 className="text-2xl font-bold text-neutral-900 mb-1">
            {t('auth.welcome')}
          </h2>
          <p className="text-sm text-neutral-500 mb-8">
            {t('auth.platform_desc')}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                {t('auth.email')}
              </label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@3fpt.sn"
                required
                autoFocus
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                {t('auth.password')}
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="input pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Erreur */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-md">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-2.5"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Connexion...
                </span>
              ) : t('auth.login')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}