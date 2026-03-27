import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus, CheckCircle, XCircle, Users, Shield, RefreshCw, AlertTriangle, Info, BarChart2 } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const fetchUsers = () => api.get('/auth/users/').then(r => r.data?.results || r.data || [])

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6, marginBottom: 8 }} />
}

export default function AdminPanel() {
  const queryClient = useQueryClient()
  const { user: me } = useAuth()

  const { data: users, isLoading, refetch } = useQuery({ queryKey: ['users'], queryFn: fetchUsers })

  const [form, setForm]       = useState({ email: '', first_name: '', last_name: '', password: '', role: 'ANALYSTE' })
  const [error, setError]     = useState(null)
  const [success, setSuccess] = useState(null)
  const [creating, setCreating] = useState(false)

  const handleCreate = async (e) => {
    e.preventDefault()
    setError(null); setSuccess(null); setCreating(true)
    try {
      await api.post('/auth/users/', form)
      setSuccess(`Utilisateur ${form.first_name} ${form.last_name} créé avec succès`)
      setForm({ email: '', first_name: '', last_name: '', password: '', role: 'ANALYSTE' })
      queryClient.invalidateQueries(['users'])
    } catch (err) {
      const d = err.response?.data
      setError(typeof d === 'string' ? d : d?.detail || JSON.stringify(d) || 'Erreur lors de la création')
    } finally {
      setCreating(false)
    }
  }

  const usersList  = Array.isArray(users) ? users : []
  const admins     = usersList.filter(u => u.role === 'ADMIN')
  const analystes  = usersList.filter(u => u.role === 'ANALYSTE')

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* En-tête */}
      <div style={{ background: 'linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(15,23,42,0.06)', borderRadius: 12, padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: '#0f172a' }}>Administration</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>Gestion des comptes utilisateurs de la plateforme</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="badge badge-warn" style={{ fontSize: 12, padding: '5px 14px' }}>
            <Shield size={12} style={{ display: 'inline', marginRight: 4 }} />
            Administrateur
          </span>
          <button onClick={() => refetch()} className="btn-secondary" style={{ padding: '7px 12px' }}>
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
        <div className="kpi-card c-orange">
          <div className="kpi-label">Total utilisateurs</div>
          <div className="kpi-value">{isLoading ? '…' : usersList.length}</div>
          <div className="kpi-sub">comptes actifs</div>
        </div>
        <div className="kpi-card c-red">
          <div className="kpi-label">Administrateurs</div>
          <div className="kpi-value">{isLoading ? '…' : admins.length}</div>
          <div className="kpi-sub">accès complet</div>
        </div>
        <div className="kpi-card c-teal">
          <div className="kpi-label">Analystes</div>
          <div className="kpi-value">{isLoading ? '…' : analystes.length}</div>
          <div className="kpi-sub">accès lecture</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: 18, alignItems: 'start' }}>

        {/* Formulaire création */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><UserPlus size={14} />Créer un utilisateur</div>
          </div>
          <div className="card-body">
            {error   && <div className="alert-box" style={{ marginBottom: 14 }}><AlertTriangle size={16} style={{ flexShrink: 0 }} />{error}</div>}
            {success && <div style={{ background: 'rgba(78,203,141,0.1)', border: '1px solid rgba(78,203,141,0.3)', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#4ecb8d', marginBottom: 14, display: 'flex', gap: 8 }}>
              <CheckCircle size={14} />{success}
            </div>}

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Prénom *</label>
                  <input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required placeholder="Prénom" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Nom *</label>
                  <input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required placeholder="Nom de famille" />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Email *</label>
                <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required placeholder="prenom.nom@3fpt.sn" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Mot de passe *</label>
                <input type="password" className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required placeholder="Minimum 8 caractères" minLength={8} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Rôle *</label>
                <select className="custom-select" style={{ width: '100%', padding: '9px 12px' }} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  <option value="ANALYSTE">Analyste — Accès lecture</option>
                  <option value="ADMIN">Administrateur — Accès complet</option>
                </select>
              </div>

              <div style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 12px', fontSize: 11, color: '#64748b', lineHeight: 1.5, border: '1px solid #e2e8f0', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                {form.role === 'ADMIN'
                  ? <><AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2, color: '#d97706' }} /><span>L&apos;administrateur aura accès à toutes les fonctionnalités, y compris la gestion des utilisateurs.</span></>
                  : <><Info size={14} style={{ flexShrink: 0, marginTop: 2, color: '#2563eb' }} /><span>L&apos;analyste peut consulter toutes les données et visualisations, sans accès à l&apos;administration.</span></>
                }
              </div>

              <button type="submit" disabled={creating} className="btn-primary" style={{ width: '100%', justifyContent: 'center', opacity: creating ? 0.7 : 1 }}>
                {creating ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <svg style={{ animation: 'spin 1s linear infinite', width: 14, height: 14 }} fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Création…
                  </span>
                ) : <><UserPlus size={14} /> Créer le compte</>}
              </button>
            </form>
          </div>
        </div>

        {/* Liste utilisateurs */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><Users size={14} />Utilisateurs ({usersList.length})</div>
          </div>
          {isLoading ? (
            <div style={{ padding: 16 }}>{Array(4).fill(0).map((_, i) => <Skeleton key={i} h={50} />)}</div>
          ) : usersList.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: '#64748b' }}>Aucun utilisateur trouvé</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    {['Utilisateur', 'Email', 'Rôle', 'Statut'].map(h => (
                      <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', fontWeight: 600, borderBottom: '1px solid #e2e8f0' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: u.role === 'ADMIN' ? 'rgba(224,92,92,0.15)' : 'rgba(61,190,170,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: u.role === 'ADMIN' ? '#e05c5c' : '#3dbeaa', flexShrink: 0 }}>
                            {(u.first_name?.[0] || u.email?.[0] || '?').toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: u.id === me?.id ? '#2563eb' : '#0f172a' }}>
                              {u.first_name} {u.last_name}
                              {u.id === me?.id && <span style={{ fontSize: 10, color: '#64748b', marginLeft: 6 }}>(vous)</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b', fontFamily: 'DM Mono, monospace' }}>{u.email}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className={`badge ${u.role === 'ADMIN' ? 'badge-alert' : 'badge-teal'}`}>
                          {u.role === 'ADMIN'
                            ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Shield size={12} /> Admin</span>
                            : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><BarChart2 size={12} /> Analyste</span>}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {u.is_active
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#4ecb8d' }}><CheckCircle size={13} />Actif</span>
                          : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#e05c5c' }}><XCircle size={13} />Inactif</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
