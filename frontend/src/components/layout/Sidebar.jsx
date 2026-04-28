import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Map, GitCompare, Settings, LogOut, ChevronRight, Shield, BarChart2, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'

/* ── Palette sidebar ────────────────────────────────────────────────────── */
const S = {
  bg:           '#0C1D3A',           /* bleu marine profond */
  bgHover:      'rgba(255,255,255,0.07)',
  border:       'rgba(255,255,255,0.09)',
  section:      'rgba(255,255,255,0.28)',
  text:         'rgba(255,255,255,0.60)',
  textStrong:   'rgba(255,255,255,0.92)',
  activeBg:     'rgba(192,74,18,0.22)',
  activeBorder: '#F97316',
  activeColor:  '#FCA171',           /* terracotta clair */
  adminBg:      'rgba(212,43,72,0.18)',
  adminBorder:  '#FB7185',
  adminColor:   '#FCA5A5',
}

export default function Sidebar() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const NAV = [
    { to: '/',           icon: LayoutDashboard, label: t('nav.home'),       desc: t('sidebar.nav_home_desc') },
    { to: '/territoire', icon: Map,             label: t('nav.territoire'), desc: t('sidebar.nav_territoire_desc') },
    { to: '/matching',   icon: GitCompare,      label: t('nav.matching'),   desc: t('sidebar.nav_matching_desc') },
  ]

  const handleLogout = () => { logout(); navigate('/login') }

  /* Initiales de l'utilisateur */
  const initials = (() => {
    const name = user?.full_name || user?.email || ''
    const parts = name.split(/[\s@]/)
    return parts.filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')
  })()

  return (
    <aside style={{
      width: 230,
      flexShrink: 0,
      background: S.bg,
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      position: 'sticky',
      top: 0,
      overflowY: 'auto',
      borderRight: `1px solid ${S.border}`,
    }}>

      {/* ── Logo ─────────────────────────────────────────────────────────── */}
      <div style={{
        padding: '20px 18px 16px',
        borderBottom: `1px solid ${S.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: 11,
      }}>
        <div style={{
          width: 42, height: 42,
          borderRadius: 10,
          background: 'rgba(255,255,255,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
          border: '1px solid rgba(255,255,255,0.15)',
          overflow: 'hidden',
        }}>
          <img src="/logo.png" alt="3FPT" style={{ width: 32, height: 32, objectFit: 'contain' }} />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.1, letterSpacing: '-0.01em' }}>3FPT</div>
          <div style={{ fontSize: 10, color: S.activeColor, marginTop: 2, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {t('sidebar.platform')}
          </div>
          <div style={{ fontSize: 9, color: S.section, marginTop: 1 }}>{t('sidebar.country')} · {new Date().getFullYear()}</div>
        </div>
      </div>

      {/* ── Navigation ───────────────────────────────────────────────────── */}
      <nav style={{ flex: 1, padding: '14px 10px' }}>
        <div style={{
          fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.14em',
          color: S.section, padding: '0 8px 10px', fontWeight: 700,
        }}>
          {t('sidebar.navigation')}
        </div>

        {NAV.map(({ to, icon: Icon, label, desc }) => (
          <NavLink key={to} to={to} end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 10px', borderRadius: 9, marginBottom: 2,
              textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s',
              background: isActive ? S.activeBg : 'transparent',
              borderLeft: isActive ? `3px solid ${S.activeBorder}` : '3px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={16} style={{ flexShrink: 0, color: isActive ? S.activeColor : S.text }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: isActive ? 700 : 500, color: isActive ? S.activeColor : S.textStrong, lineHeight: 1.2 }}>
                    {label}
                  </div>
                  <div style={{ fontSize: 10, color: S.text, marginTop: 1 }}>{desc}</div>
                </div>
                {isActive && <ChevronRight size={12} style={{ flexShrink: 0, color: S.activeColor, opacity: 0.8 }} />}
              </>
            )}
          </NavLink>
        ))}

        {/* ── Admin ─────────────────────────────────────────────────────── */}
        {user?.role === 'ADMIN' && (
          <>
            <div style={{ height: 1, background: S.border, margin: '14px 8px' }} />
            <div style={{
              fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.14em',
              color: S.section, padding: '0 8px 10px', fontWeight: 700,
            }}>
              {t('nav.admin')}
            </div>
            <NavLink to="/admin-panel"
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 10px', borderRadius: 9, marginBottom: 2,
                textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s',
                background: isActive ? S.adminBg : 'transparent',
                borderLeft: isActive ? `3px solid ${S.adminBorder}` : '3px solid transparent',
              })}
            >
              {({ isActive }) => (
                <>
                  <Settings size={16} style={{ flexShrink: 0, color: isActive ? S.adminColor : S.text }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: isActive ? 700 : 500, color: isActive ? S.adminColor : S.textStrong }}>
                      {t('nav.admin')}
                    </div>
                    <div style={{ fontSize: 10, color: S.text, marginTop: 1 }}>{t('sidebar.admin_users')}</div>
                  </div>
                </>
              )}
            </NavLink>
          </>
        )}

        {/* ── Stat décorative ───────────────────────────────────────────── */}
        <div style={{ margin: '20px 4px 4px', padding: '12px 14px', background: 'rgba(255,255,255,0.05)', borderRadius: 10, border: `1px solid ${S.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <TrendingUp size={12} style={{ color: S.activeColor }} />
            <span style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: S.section, fontWeight: 700 }}>
              {t('sidebar.data')}
            </span>
          </div>
          <div style={{ fontSize: 18, fontFamily: 'DM Serif Display, serif', color: '#FFFFFF', lineHeight: 1 }}>100 478</div>
          <div style={{ fontSize: 10, color: S.text, marginTop: 2 }}>{t('sidebar.requests_saved')}</div>
          <div style={{ marginTop: 8, height: 3, background: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: '73%', height: '100%', background: `linear-gradient(90deg, ${S.activeBorder}, ${S.activeColor})`, borderRadius: 2 }} />
          </div>
        </div>
      </nav>

      {/* ── Utilisateur ──────────────────────────────────────────────────── */}
      <div style={{ padding: '12px 14px 14px', borderTop: `1px solid ${S.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8, flexShrink: 0,
            background: user?.role === 'ADMIN'
              ? 'rgba(251, 113, 133, 0.2)'
              : 'rgba(192, 74, 18, 0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 800, letterSpacing: '-0.02em',
            color: user?.role === 'ADMIN' ? '#FCA5A5' : S.activeColor,
            border: `1px solid ${user?.role === 'ADMIN' ? 'rgba(251,113,133,0.3)' : 'rgba(192,74,18,0.3)'}`,
          }}>
            {initials || (user?.role === 'ADMIN' ? <Shield size={14} /> : <BarChart2 size={14} />)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 12, fontWeight: 700, color: S.textStrong,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {user?.full_name || user?.email || '—'}
            </div>
            <div style={{
              fontSize: 10, marginTop: 2, fontWeight: 600,
              color: user?.role === 'ADMIN' ? '#FCA5A5' : S.activeColor,
            }}>
              {user?.role === 'ADMIN' ? `● ${t('auth.admin_label')}` : `● ${t('auth.analyst_label')}`}
            </div>
          </div>
        </div>

        <button onClick={handleLogout} style={{
          width: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          padding: '8px 10px',
          background: 'rgba(212, 43, 72, 0.1)',
          border: '1px solid rgba(212, 43, 72, 0.22)',
          borderRadius: 8,
          fontSize: 12, fontWeight: 600,
          color: '#FCA5A5',
          cursor: 'pointer',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          transition: 'all 0.2s',
          letterSpacing: '0.01em',
        }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(212,43,72,0.18)'
            e.currentTarget.style.borderColor = 'rgba(212,43,72,0.4)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(212,43,72,0.1)'
            e.currentTarget.style.borderColor = 'rgba(212,43,72,0.22)'
          }}
        >
          <LogOut size={13} />
          {t('auth.logout')}
        </button>
      </div>
    </aside>
  )
}
