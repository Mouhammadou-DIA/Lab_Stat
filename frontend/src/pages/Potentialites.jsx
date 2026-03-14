import React from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { FileSpreadsheet } from 'lucide-react'
import { Layout } from '../components/layout/Layout'
import { BaseChart, PALETTE } from '../components/charts/BaseChart'
import { FilterBar, FilterSelect } from '../components/ui/FilterBar'
import { KpiCard } from '../components/ui/KpiCard'
import { KpiSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { SenegalMap } from '../components/maps/SenegalMap'
import { useFilters } from '../hooks/useFilters'
import { exportToExcel } from '../services/export'
import api from '../services/api'

const fetchStats = (url, params) => api.get(url, { params }).then(r => r.data)

export default function Potentialites() {
  const { t } = useTranslation()
  const { filters, setFilter, resetFilters, activeCount } = useFilters({})

  const { data: stats,   isLoading: sl } = useQuery({ queryKey: ['stats-potentialites', filters], queryFn: () => fetchStats('/stats/potentialites/', filters) })
  const { data: regions } = useQuery({ queryKey: ['regions'], queryFn: () => fetchStats('/regions/', { page_size: 50 }) })

  const secteursOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis:   { type: 'value' },
    yAxis:   {
      type: 'category',
      data: (stats?.top_secteurs || []).map(s => s.secteur),
      axisLabel: { fontSize: 10, width: 150, overflow: 'truncate' },
    },
    series: [{
      type: 'bar',
      data: (stats?.top_secteurs || []).map(s => s.total),
      itemStyle: { borderRadius: [0, 4, 4, 0], color: (p) => PALETTE[p.dataIndex % PALETTE.length] },
      label: { show: true, position: 'right', fontSize: 10 },
    }],
  }

  const regionOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} communes ({d}%)' },
    series: [{
      type: 'pie', radius: '65%',
      label: { formatter: '{b}\n{d}%', fontSize: 11 },
      data: (stats?.par_region || []).map(r => ({
        name: r.commune__departement__region__nom || 'Non précisé',
        value: r.nb_communes,
      })),
    }],
  }

  const carteData = (stats?.toutes || []).map(p => ({
    id_commune: p.commune__id_commune,
    name:       p.commune__nom,
    value:      1,
    label:      p.potentiel_dominant,
  }))

  const handleExportExcel = () => exportToExcel(
    (stats?.toutes || []).map(p => ({
      'Commune':     p.commune__nom,
      'Département': p.commune__departement__nom,
      'Région':      p.commune__departement__region__nom,
      'Potentiel':   p.potentiel_dominant,
    })),
    'potentialites_3fpt'
  )

  return (
    <Layout title={t('pages.potentialites_title')} subtitle={`${stats?.total || '—'} communes analysées`}>

      <FilterBar onReset={resetFilters} activeCount={activeCount}>
        <FilterSelect label={t('common.region')} value={filters.region}
          onChange={v => setFilter('region', v)}
          options={(regions?.results || []).map(r => ({ value: r.id, label: r.nom }))} />
        <div className="flex gap-2 ml-auto self-end">
          <button onClick={handleExportExcel} className="btn-secondary text-xs"><FileSpreadsheet size={14} /> Excel</button>
        </div>
      </FilterBar>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {sl ? Array(3).fill(0).map((_, i) => <KpiSkeleton key={i} />) : (
          <>
            <KpiCard label="Communes analysées" value={stats?.total}                              color="blue"   />
            <KpiCard label="Secteurs identifiés" value={stats?.top_secteurs?.length || 0}         color="green"  />
            <KpiCard label="Secteur dominant"    value={stats?.top_secteurs?.[0]?.secteur?.slice(0, 25)} color="orange" />
          </>
        )}
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
        <div className="lg:col-span-3">
          <BaseChart title="Top 20 secteurs porteurs" options={secteursOption} loading={sl} height="480px" />
        </div>
        <div className="lg:col-span-2">
          <BaseChart title="Communes analysées par région" options={regionOption} loading={sl} height="480px" />
        </div>
      </div>

      {/* Carte */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">Carte des potentialités économiques</h3>
        <SenegalMap geojsonUrl="/geojson/communes.geojson" data={carteData} valueKey="value" height="380px" />
      </div>

      {/* Tableau */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-700">Potentialités par commune</h3>
        </div>
        {sl ? <TableSkeleton rows={10} /> : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-100 sticky top-0">
                <tr>
                  {['Commune', 'Département', 'Région', 'Potentiel dominant'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-neutral-500 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50">
                {(stats?.toutes || []).map((p, i) => (
                  <tr key={i} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-neutral-800">{p.commune__nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{p.commune__departement__nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{p.commune__departement__region__nom}</td>
                    <td className="px-4 py-3 text-neutral-700 max-w-[400px]">
                      <div className="flex flex-wrap gap-1">
                        {p.potentiel_dominant?.split(',').slice(0, 4).map((s, j) => (
                          <span key={j} className="badge badge-blue text-xs">{s.trim()}</span>
                        ))}
                        {p.potentiel_dominant?.split(',').length > 4 && (
                          <span className="badge badge-blue text-xs">+{p.potentiel_dominant.split(',').length - 4}</span>
                        )}
                      </div>
                    </td>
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
