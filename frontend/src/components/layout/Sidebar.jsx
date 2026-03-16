import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Map, GitCompare, Settings, LogOut, ChevronRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Accueil',      desc: 'Vue nationale' },
  { to: '/territoire', icon: Map,             label: 'Territoire',   desc: 'Régions & Communes' },
  { to: '/matching',   icon: GitCompare,      label: 'Matching',     desc: 'Offre vs Demande' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <aside style={{
      width: 220, flexShrink: 0,
      background: '#161e2e',
      borderRight: '1px solid #2a3650',
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0,
      overflowY: 'auto',
    }}>
      {/* Logo */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid #2a3650' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, background: '#e8a020', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: '#000', flexShrink: 0 }}>
            SN
          </div>
          <div>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 15, color: '#fff', lineHeight: 1.2 }}>3FPT</div>
            <div style={{ fontSize: 9, color: '#6b7a99', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Plateforme décisionnelle</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '12px 10px' }}>
        <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#3a4a60', padding: '4px 6px 10px', fontWeight: 700 }}>
          Navigation
        </div>
        {NAV.map(({ to, icon: Icon, label, desc }) => (
          <NavLink key={to} to={to} end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 10px', borderRadius: 8, marginBottom: 2,
              textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s',
              background: isActive ? 'rgba(232,160,32,0.12)' : 'transparent',
              borderLeft: isActive ? '3px solid #e8a020' : '3px solid transparent',
              color: isActive ? '#e8a020' : '#6b7a99',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={16} style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: isActive ? 600 : 500, color: isActive ? '#e8a020' : '#d8e0f0' }}>{label}</div>
                  <div style={{ fontSize: 10, color: '#6b7a99', marginTop: 1 }}>{desc}</div>
                </div>
                {isActive && <ChevronRight size={12} style={{ flexShrink: 0, opacity: 0.7 }} />}
              </>
            )}
          </NavLink>
        ))}

        {user?.role === 'ADMIN' && (
          <>
            <div style={{ height: 1, background: '#2a3650', margin: '12px 6px 12px' }} />
            <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#3a4a60', padding: '0 6px 10px', fontWeight: 700 }}>
              Administration
            </div>
            <NavLink to="/admin-panel"
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 10px', borderRadius: 8, marginBottom: 2,
                textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s',
                background: isActive ? 'rgba(224,92,92,0.1)' : 'transparent',
                borderLeft: isActive ? '3px solid #e05c5c' : '3px solid transparent',
              })}
            >
              {({ isActive }) => (
                <>
                  <Settings size={16} style={{ flexShrink: 0, color: isActive ? '#e05c5c' : '#6b7a99' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: isActive ? 600 : 500, color: isActive ? '#e05c5c' : '#d8e0f0' }}>Administration</div>
                    <div style={{ fontSize: 10, color: '#6b7a99', marginTop: 1 }}>Gestion utilisateurs</div>
                  </div>
                </>
              )}
            </NavLink>
          </>
        )}
      </nav>

      {/* Utilisateur connecté */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #2a3650' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: user?.role === 'ADMIN' ? 'rgba(224,92,92,0.15)' : 'rgba(61,190,170,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: user?.role === 'ADMIN' ? '#e05c5c' : '#3dbeaa', flexShrink: 0 }}>
            {(user?.first_name?.[0] || user?.email?.[0] || '?').toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#d8e0f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.full_name || user?.email || '—'}
            </div>
            <div style={{ fontSize: 10, color: user?.role === 'ADMIN' ? '#e05c5c' : '#3dbeaa', marginTop: 1 }}>
              {user?.role === 'ADMIN' ? '🛡 Administrateur' : '📊 Analyste'}
            </div>
          </div>
        </div>
        <button onClick={handleLogout} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
          padding: '7px 10px', background: 'rgba(224,92,92,0.06)', border: '1px solid rgba(224,92,92,0.2)',
          borderRadius: 8, fontSize: 12, color: '#e05c5c', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
          transition: 'all 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(224,92,92,0.12)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(224,92,92,0.06)'}
        >
          <LogOut size={13} />
          Se déconnecter
        </button>
      </div>
    </aside>
  )
}
