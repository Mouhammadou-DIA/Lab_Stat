import React from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { LogOut, User, Globe, Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import clsx from 'clsx'

export function Header({ title, subtitle }) {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const toggleLang = () => {
  const next = i18n.language.startsWith('fr') ? 'en' : 'fr'
  i18n.changeLanguage(next)
  localStorage.setItem('lang', next)
}
  return (
    <header className="bg-white border-b border-neutral-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
      {/* Titre page */}
      <div>
        {title && <h1 className="text-lg font-semibold text-neutral-900">{title}</h1>}
        {subtitle && <p className="text-sm text-neutral-500 mt-0.5">{subtitle}</p>}
      </div>

      {/* Actions droite */}
      <div className="flex items-center gap-3">
        {/* Langue */}
        <button
          onClick={toggleLang}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-600
                     border border-neutral-200 rounded-md hover:bg-neutral-50 transition-colors"
          title="Changer la langue"
        >
          <Globe size={13} />
          {i18n.language === 'fr' ? 'EN' : 'FR'}
        </button>

        {/* Notifications placeholder */}
        <button className="relative p-1.5 text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors">
          <Bell size={18} />
        </button>

        {/* Utilisateur */}
        <div className="flex items-center gap-2 pl-3 border-l border-neutral-200">
          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
            <User size={15} className="text-primary-600" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-neutral-800 leading-tight">
              {user?.full_name || user?.email}
            </p>
            <p className="text-xs text-neutral-400 leading-tight capitalize">
              {user?.role?.toLowerCase()}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="ml-2 p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-50
                       rounded-md transition-colors"
            title={t('auth.logout')}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}
