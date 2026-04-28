import React from 'react'
import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-8xl font-bold text-neutral-200 font-mono">404</p>
        <h1 className="text-2xl font-semibold text-neutral-800 mt-4 mb-2">{t('not_found.title')}</h1>
        <p className="text-neutral-500 mb-8">{t('not_found.subtitle')}</p>
        <Link to="/" className="btn-primary">
          <Home size={16} /> {t('not_found.back_home')}
        </Link>
      </div>
    </div>
  )
}
