import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Layout } from '../components/layout/Layout'
import { FilterBar, FilterSelect } from '../components/ui/FilterBar'
import { KpiCard } from '../components/ui/KpiCard'
import { KpiSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { useFilters } from '../hooks/useFilters'
import { MapPin, Building, Map } from 'lucide-react'
import api from '../services/api'

const fetch = (url, params) => api.get(url, { params }).then((r) => r.data)

export default function Localites() {
  const { t } = useTranslation()
  const { filters, setFilter, resetFilters, activeCount } = useFilters({})
  const [page, setPage] = useState(1)

  const { data: regions,      isLoading: l1 } = useQuery({ queryKey: ['regions'],      queryFn: () => fetch('/regions/', { page_size: 100 }) })
  const { data: departements, isLoading: l2 } = useQuery({ queryKey: ['departements', filters], queryFn: () => fetch('/departements/', { ...filters, page_size: 100 }) })
  const { data: communes,     isLoading: l3 } = useQuery({ queryKey: ['communes', filters, page], queryFn: () => fetch('/communes/', { ...filters, page }) })

  return (
    <Layout title={t('nav.localites')} subtitle="Régions, départements et communes du Sénégal">

      <FilterBar onReset={resetFilters} activeCount={activeCount}>
        <FilterSelect
          label={t('common.region')}
          value={filters.departement__region}
          onChange={(v) => { setFilter('departement__region', v); setPage(1) }}
          options={(regions?.results || []).map((r) => ({ value: r.id, label: r.nom }))}
        />
        <FilterSelect
          label={t('common.departement')}
          value={filters.departement}
          onChange={(v) => { setFilter('departement', v); setPage(1) }}
          options={(departements?.results || []).map((d) => ({ value: d.id, label: d.nom }))}
        />
      </FilterBar>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {l1 ? <KpiSkeleton /> : <KpiCard label="Régions"      value={regions?.count}      icon={Map}      color="blue"   />}
        {l2 ? <KpiSkeleton /> : <KpiCard label="Départements" value={departements?.count}  icon={Building} color="green"  />}
        {l3 ? <KpiSkeleton /> : <KpiCard label="Communes"     value={communes?.count}      icon={MapPin}   color="orange" />}
      </div>

      {/* Tableau communes */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-700">
            Communes — page {page} / {Math.ceil((communes?.count || 0) / 50)}
          </h3>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={!communes?.previous} className="btn-secondary text-xs px-3 py-1.5">Préc.</button>
            <button onClick={() => setPage((p) => p + 1)} disabled={!communes?.next} className="btn-secondary text-xs px-3 py-1.5">Suiv.</button>
          </div>
        </div>
        {l3 ? <TableSkeleton rows={10} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-100">
                <tr>
                  {['ID', 'Commune', 'Département', 'Région'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-neutral-500 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50">
                {(communes?.results || []).map((c, i) => (
                  <tr key={i} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-neutral-400">{c.id_commune}</td>
                    <td className="px-4 py-3 font-medium text-neutral-800">{c.nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{c.departement?.nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{c.departement?.region?.nom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  )
}