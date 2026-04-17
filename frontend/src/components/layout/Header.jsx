import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { LogOut, User, Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

/* Sélecteur de langue FR / EN — affiche les deux, surligne l'actif */
function LangSwitcher() {
  const { i18n, t } = useTranslation()
  const isFr = i18n.language.startsWith('fr')

  const setLang = (lang) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('lang', lang)
  }

  const base = {
    border: 'none', cursor: 'pointer', padding: '4px 10px',
    fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    transition: 'all 0.15s',
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center',
      background: 'var(--bg)',
      border: '1.5px solid var(--border)',
      borderRadius: 8,
      overflow: 'hidden',
      height: 30,
    }}>
      <button
        onClick={() => setLang('fr')}
        style={{
          ...base,
          background: isFr ? 'var(--primary)' : 'transparent',
          color: isFr ? '#FFFFFF' : 'var(--text-muted)',
          borderRight: '1px solid var(--border)',
        }}
        title={t('common.switch_french')}
      >
        FR
      </button>
      <button
        onClick={() => setLang('en')}
        style={{
          ...base,
          background: !isFr ? 'var(--primary)' : 'transparent',
          color: !isFr ? '#FFFFFF' : 'var(--text-muted)',
        }}
        title={t('common.switch_english')}
      >
        EN
      </button>
    </div>
  )
}

export function Header({ title, subtitle }) {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  const initials = (() => {
    const name = user?.full_name || user?.email || ''
    return name.split(/[\s@]/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')
  })()

  return (
    <header style={{
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      height: 52,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexShrink: 0,
      position: 'sticky',
      top: 0,
      zIndex: 40,
      boxShadow: '0 1px 0 var(--border)',
    }}>
      {/* Titre */}
      <div>
        {title    && <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--heading)', margin: 0, lineHeight: 1 }}>{title}</h1>}
        {subtitle && <p  style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0', lineHeight: 1 }}>{subtitle}</p>}
      </div>

      {/* Actions droite */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>

        {/* Sélecteur de langue */}
        <LangSwitcher />

        {/* Notifications */}
        <button style={{
          background: 'none', border: 'none', cursor: 'pointer',
          padding: 6, color: 'var(--text-muted)', borderRadius: 6,
          display: 'flex', alignItems: 'center',
          transition: 'color 0.15s, background 0.15s',
        }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg)'; e.currentTarget.style.color = 'var(--text)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)' }}
        >
          <Bell size={17} />
        </button>

        {/* Séparateur */}
        <div style={{ width: 1, height: 22, background: 'var(--border)' }} />

        {/* Utilisateur */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8, flexShrink: 0,
            background: user?.role === 'ADMIN' ? 'rgba(212,43,72,0.1)' : 'var(--primary-light)',
            border: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 800, color: user?.role === 'ADMIN' ? '#D42B48' : 'var(--primary)',
          }}>
            {initials || <User size={14} />}
          </div>
          <div style={{ display: 'none' }} className="sm-block">
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--heading)', lineHeight: 1.2 }}>
              {user?.full_name || user?.email}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1 }}>
              {user?.role === 'ADMIN' ? t('auth.admin_label') : t('auth.analyst_label')}
            </div>
          </div>
          <button
            onClick={handleLogout}
            title={t('auth.logout')}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              padding: 6, color: 'var(--text-muted)', borderRadius: 6,
              display: 'flex', alignItems: 'center',
              transition: 'color 0.15s, background 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(212,43,72,0.08)'; e.currentTarget.style.color = '#D42B48' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}
