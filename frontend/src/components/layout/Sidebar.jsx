import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard, FileText, BookOpen, TrendingUp,
  Sparkles, MapPin, ChevronLeft, ChevronRight,
  Settings
} from 'lucide-react'
import clsx from 'clsx'
import { useAuth } from '../../context/AuthContext'

const NAV_ITEMS = [
  { key: 'home',          path: '/',               icon: LayoutDashboard },
  { key: 'demandes',      path: '/demandes',        icon: FileText        },
  { key: 'offres',        path: '/offres',          icon: BookOpen        },
  { key: 'marche',        path: '/marche',          icon: TrendingUp      },
  { key: 'potentialites', path: '/potentialites',   icon: Sparkles        },
  { key: 'localites',     path: '/localites',       icon: MapPin          },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const location = useLocation()

  return (
    <aside
      className={clsx(
        'flex flex-col h-screen bg-neutral-900 text-white transition-all duration-200 flex-shrink-0',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className={clsx(
        'flex items-center gap-3 px-4 py-5 border-b border-neutral-800',
        collapsed && 'justify-center px-0'
      )}>
        <img src="/logo.png" alt="3FPT" className="w-8 h-8 object-contain rounded-lg" />
        {!collapsed && (
          <div>
            <p className="text-sm font-bold text-white leading-tight">3FPT</p>
            <p className="text-[10px] text-neutral-400 leading-tight">Plateforme</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {!collapsed && (
          <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-widest px-3 mb-2">
            Navigation
          </p>
        )}
        {NAV_ITEMS.map(({ key, path, icon: Icon }) => (
          <NavLink
            key={key}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors duration-150',
                collapsed && 'justify-center px-0 py-3',
                isActive
                  ? 'bg-primary-500 text-white'
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
              )
            }
            title={collapsed ? t(`nav.${key}`) : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{t(`nav.${key}`)}</span>}
          </NavLink>
        ))}

        {/* Admin uniquement */}
        {isAdmin && (
          <>
            {!collapsed && (
              <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-widest px-3 mt-4 mb-2">
                Admin
              </p>
            )}
            <NavLink
              to="/admin-panel"
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors duration-150',
                  collapsed && 'justify-center px-0 py-3',
                  isActive
                    ? 'bg-primary-500 text-white'
                    : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                )
              }
            >
              <Settings size={18} className="flex-shrink-0" />
              {!collapsed && <span>{t('nav.admin')}</span>}
            </NavLink>
          </>
        )}
      </nav>

      {/* Toggle collapse */}
      <div className="px-2 py-3 border-t border-neutral-800">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={clsx(
            'w-full flex items-center gap-2 px-3 py-2 rounded-md text-neutral-500',
            'hover:bg-neutral-800 hover:text-white transition-colors text-sm',
            collapsed && 'justify-center'
          )}
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Réduire</span></>}
        </button>
      </div>
    </aside>
  )
}
