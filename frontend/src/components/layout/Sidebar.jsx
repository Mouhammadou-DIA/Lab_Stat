import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Map, GitCompare, Settings, LogOut, ChevronRight, Shield, BarChart2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Accueil',      desc: 'Vue nationale' },
  { to: '/territoire', icon: Map,             label: 'Territoire',   desc: 'Régions & Communes' },
  { to: '/matching',   icon: GitCompare,      label: 'Matching',     desc: 'Offre vs Demande' },
]

const SIDEBAR = {
  bg: '#ffffff',
  border: '#e2e8f0',
  navMuted: '#64748b',
  navText: '#334155',
  activeBg: 'rgba(37, 99, 235, 0.1)',
  activeBorder: '#2563eb',
  activeColor: '#2563eb',
  section: '#94a3b8',
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <aside style={{
      width: 220, flexShrink: 0,
      background: SIDEBAR.bg,
      borderRight: `1px solid ${SIDEBAR.border}`,
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0,
      overflowY: 'auto',
    }}>
      <div style={{ padding: '16px 16px 14px', borderBottom: `1px solid ${SIDEBAR.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/logo.png"
            alt="3FPT"
            style={{ height: 40, width: 'auto', flexShrink: 0 }}
          />
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>3FPT</div>
            <div style={{ fontSize: 10, color: '#64748b', marginTop: 2, lineHeight: 1.3 }}>Plateforme Décisionnelle</div>
            <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 1 }}>Sénégal</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '12px 10px' }}>
        <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: SIDEBAR.section, padding: '4px 6px 10px', fontWeight: 700 }}>
          Navigation
        </div>
        {NAV.map(({ to, icon: Icon, label, desc }) => (
          <NavLink key={to} to={to} end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 10px', borderRadius: 8, marginBottom: 2,
              textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s',
              background: isActive ? SIDEBAR.activeBg : 'transparent',
              borderLeft: isActive ? `3px solid ${SIDEBAR.activeBorder}` : '3px solid transparent',
              color: isActive ? SIDEBAR.activeColor : SIDEBAR.navMuted,
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={16} style={{ flexShrink: 0, color: isActive ? SIDEBAR.activeColor : SIDEBAR.navMuted }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: isActive ? 600 : 500, color: isActive ? SIDEBAR.activeColor : SIDEBAR.navText }}>{label}</div>
                  <div style={{ fontSize: 10, color: SIDEBAR.navMuted, marginTop: 1 }}>{desc}</div>
                </div>
                {isActive && <ChevronRight size={12} style={{ flexShrink: 0, opacity: 0.7, color: SIDEBAR.activeColor }} />}
              </>
            )}
          </NavLink>
        ))}

        {user?.role === 'ADMIN' && (
          <>
            <div style={{ height: 1, background: SIDEBAR.border, margin: '12px 6px 12px' }} />
            <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: SIDEBAR.section, padding: '0 6px 10px', fontWeight: 700 }}>
              Administration
            </div>
            <NavLink to="/admin-panel"
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 10px', borderRadius: 8, marginBottom: 2,
                textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s',
                background: isActive ? 'rgba(225, 29, 72, 0.08)' : 'transparent',
                borderLeft: isActive ? '3px solid #e11d48' : '3px solid transparent',
              })}
            >
              {({ isActive }) => (
                <>
                  <Settings size={16} style={{ flexShrink: 0, color: isActive ? '#e11d48' : SIDEBAR.navMuted }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: isActive ? 600 : 500, color: isActive ? '#e11d48' : SIDEBAR.navText }}>Administration</div>
                    <div style={{ fontSize: 10, color: SIDEBAR.navMuted, marginTop: 1 }}>Gestion utilisateurs</div>
                  </div>
                </>
              )}
            </NavLink>
          </>
        )}
      </nav>

      <div style={{ padding: '12px 16px', borderTop: `1px solid ${SIDEBAR.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: user?.role === 'ADMIN' ? 'rgba(225, 29, 72, 0.12)' : 'rgba(8, 145, 178, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {user?.role === 'ADMIN'
              ? <Shield size={15} style={{ color: '#e11d48' }} />
              : <BarChart2 size={15} style={{ color: '#0891b2' }} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: SIDEBAR.navText, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.full_name || user?.email || '—'}
            </div>
            <div style={{ fontSize: 10, color: user?.role === 'ADMIN' ? '#e11d48' : '#0891b2', marginTop: 1, display: 'flex', alignItems: 'center', gap: 4 }}>
              {user?.role === 'ADMIN' ? 'Administrateur' : 'Analyste'}
            </div>
          </div>
        </div>
        <button onClick={handleLogout} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
          padding: '7px 10px', background: 'rgba(225, 29, 72, 0.06)', border: '1px solid rgba(225, 29, 72, 0.2)',
          borderRadius: 8, fontSize: 12, color: '#e11d48', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
          transition: 'all 0.2s',
        }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(225, 29, 72, 0.1)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(225, 29, 72, 0.06)' }}
        >
          <LogOut size={13} />
          Se déconnecter
        </button>
      </div>
    </aside>
  )
}
