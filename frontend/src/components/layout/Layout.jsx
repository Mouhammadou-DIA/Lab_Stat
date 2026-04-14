import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import ChatWidget from '../ui/ChatWidget'
import { useAuth } from '../../context/AuthContext'

export default function Layout() {
  const { user } = useAuth()

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      <Sidebar />
      <main style={{ flex: 1, overflowY: 'auto', minWidth: 0 }}>
        <Outlet />
      </main>
      {/* ChatWidget visible uniquement pour les utilisateurs connectés */}
      {user && <ChatWidget />}
    </div>
  )
}
