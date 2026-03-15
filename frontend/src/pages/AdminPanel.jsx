import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Layout } from '../components/layout/Layout'
import { TableSkeleton } from '../components/ui/Skeleton'
import { UserPlus, Trash2, CheckCircle, XCircle } from 'lucide-react'
import api from '../services/api'

const fetchUsers = () => api.get('/auth/users/').then(r => r.data?.results || r.data || [])

export default function AdminPanel() {
  const queryClient = useQueryClient()
  const { data: users, isLoading } = useQuery({ queryKey: ['users'], queryFn: fetchUsers })

  const [form, setForm] = useState({ email: '', first_name: '', last_name: '', password: '', role: 'ANALYSTE' })
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const createUser = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    try {
      await api.post('/auth/users/', form)
      setSuccess('Utilisateur créé avec succès')
      setForm({ email: '', first_name: '', last_name: '', password: '', role: 'ANALYSTE' })
      queryClient.invalidateQueries(['users'])
    } catch (err) {
      setError(err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Erreur lors de la création')
    }
  }

  return (
    <Layout title="Administration" subtitle="Gestion des utilisateurs">

      {/* Formulaire création */}
      <div className="card p-6 mb-6">
        <h3 className="text-sm font-semibold text-neutral-700 mb-4 flex items-center gap-2">
          <UserPlus size={16} /> Créer un utilisateur
        </h3>
        <form onSubmit={createUser} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Prénom</label>
            <input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Nom</label>
            <input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Email</label>
            <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Mot de passe</label>
            <input type="password" className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Rôle</label>
            <select className="select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              <option value="ANALYSTE">Analyste</option>
              <option value="ADMIN">Administrateur</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full justify-center">
              <UserPlus size={14} /> Créer
            </button>
          </div>
        </form>
        {error   && <p className="mt-3 text-sm text-red-600 bg-red-50 px-4 py-2 rounded-md">{error}</p>}
        {success && <p className="mt-3 text-sm text-green-600 bg-green-50 px-4 py-2 rounded-md">{success}</p>}
      </div>

      {/* Liste utilisateurs */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-700">Utilisateurs ({users?.length || 0})</h3>
        </div>
        {isLoading ? <TableSkeleton rows={5} /> : (
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-100">
              <tr>
                {['Nom', 'Email', 'Rôle', 'Statut'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-neutral-500 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-50">
              {(users || []).map((u, i) => (
                <tr key={i} className="hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium text-neutral-800">{u.first_name} {u.last_name}</td>
                  <td className="px-4 py-3 text-neutral-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={u.role === 'ADMIN' ? 'badge badge-red' : 'badge badge-blue'}>{u.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    {u.is_active
                      ? <span className="flex items-center gap-1 text-green-600 text-xs"><CheckCircle size={13} /> Actif</span>
                      : <span className="flex items-center gap-1 text-red-500 text-xs"><XCircle size={13} /> Inactif</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  )
}