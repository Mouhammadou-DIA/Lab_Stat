import React, { useState } from 'react'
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

export default function Marche() {
  const { t } = useTranslation()
  const { filters, setFilter, resetFilters, activeCount } = useFilters({})
  const [page, setPage] = useState(1)

  const { data: stats,   isLoading: sl } = useQuery({ queryKey: ['stats-marche', filters],    queryFn: () => fetchStats('/stats/marche/', filters) })
  const { data: regions } = useQuery({ queryKey: ['regions'], queryFn: () => fetchStats('/regions/', { page_size: 50 }) })

  // Scatter NEET vs Emploi
  const scatterOption = {
    tooltip: { formatter: p => `<b>${p.data[2]}</b><br/>NEET: ${p.data[0]}%<br/>Emploi: ${p.data[1]}%` },
    xAxis: { name: 'Taux NEET (%)',   type: 'value', axisLabel: { formatter: v => `${v}%` } },
    yAxis: { name: 'Taux Emploi (%)', type: 'value', axisLabel: { formatter: v => `${v}%` } },
    series: [{
      type: 'scatter',
      data: (stats?.toutes_communes || []).map(m => [m.taux_neet, m.taux_emploi, m.commune__nom]),
      itemStyle: {
        color: p => {
          const n = p.data[0]
          if (n >= 60) return '#ef4444'
          if (n >= 40) return '#f97316'
          if (n >= 20) return '#f59e0b'
          return '#10b981'
        },
        opacity: 0.75,
      },
      symbolSize: 8,
    }],
  }

  // Top NEET
  const topNeetOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: (stats?.top_neet || []).map(m => m.commune__nom),
      axisLabel: { rotate: 35, fontSize: 10 },
    },
    yAxis: { type: 'value', axisLabel: { formatter: v => `${v}%` } },
    series: [{
      type: 'bar',
      data: (stats?.top_neet || []).map(m => ({
        value: m.taux_neet,
        itemStyle: { color: m.taux_neet >= 60 ? '#ef4444' : m.taux_neet >= 40 ? '#f97316' : '#f59e0b', borderRadius: [4, 4, 0, 0] },
      })),
      label: { show: true, position: 'top', formatter: p => `${p.value}%`, fontSize: 10 },
    }],
  }

  // Top Emploi
  const topEmploiOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: (stats?.top_emploi || []).map(m => m.commune__nom),
      axisLabel: { rotate: 35, fontSize: 10 },
    },
    yAxis: { type: 'value', axisLabel: { formatter: v => `${v}%` } },
    series: [{
      type: 'bar',
      data: (stats?.top_emploi || []).map(m => m.taux_emploi),
      itemStyle: { borderRadius: [4, 4, 0, 0], color: PALETTE[2] },
      label: { show: true, position: 'top', formatter: p => `${p.value}%`, fontSize: 10 },
    }],
  }

  // NEET par région
  const regionOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'value', axisLabel: { formatter: v => `${v}%` } },
    yAxis: {
      type: 'category',
      data: (stats?.par_region || []).map(r => r.commune__departement__region__nom || 'Non précisé'),
      axisLabel: { fontSize: 10 },
    },
    series: [
      {
        name: 'NEET moyen',
        type: 'bar',
        data: (stats?.par_region || []).map(r => parseFloat(r.neet_moyen?.toFixed(1) || 0)),
        itemStyle: { borderRadius: [0, 4, 4, 0], color: '#ef4444' },
        label: { show: true, position: 'right', fontSize: 10, formatter: p => `${p.value}%` },
      },
      {
        name: 'Emploi moyen',
        type: 'bar',
        data: (stats?.par_region || []).map(r => parseFloat(r.emploi_moyen?.toFixed(1) || 0)),
        itemStyle: { borderRadius: [0, 4, 4, 0], color: '#10b981' },
        label: { show: true, position: 'right', fontSize: 10, formatter: p => `${p.value}%` },
      },
    ],
    legend: { top: 0, data: ['NEET moyen', 'Emploi moyen'] },
  }

  const carteData = (stats?.toutes_communes || []).map(m => ({
    id_commune: m.commune__id_commune,
    name:       m.commune__nom,
    value:      m.taux_neet,
  }))

  const handleExportExcel = () => exportToExcel(
    (stats?.toutes_communes || []).map(m => ({
      'Commune':        m.commune__nom,
      'Département':    m.commune__departement__nom,
      'Région':         m.commune__departement__region__nom,
      'Taux NEET (%)':  m.taux_neet,
      'Taux emploi (%)': m.taux_emploi,
      'Urgence': m.taux_neet >= 60 ? 'CRITIQUE' : m.taux_neet >= 40 ? 'ÉLEVÉ' : m.taux_neet >= 20 ? 'MODÉRÉ' : 'FAIBLE',
    })),
    'marche_travail_3fpt'
  )

  return (
    <Layout title={t('pages.marche_title')} subtitle={`${stats?.total || '—'} communes analysées`}>

      <FilterBar onReset={resetFilters} activeCount={activeCount}>
        <FilterSelect label={t('common.region')} value={filters.region}
          onChange={v => setFilter('region', v)}
          options={(regions?.results || []).map(r => ({ value: r.id, label: r.nom }))} />
        <div className="flex gap-2 ml-auto self-end">
          <button onClick={handleExportExcel} className="btn-secondary text-xs"><FileSpreadsheet size={14} /> Excel</button>
        </div>
      </FilterBar>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {sl ? Array(4).fill(0).map((_, i) => <KpiSkeleton key={i} />) : (
          <>
            <KpiCard label="NEET moyen"      value={stats?.neet_moyen   ? `${stats.neet_moyen}%`   : '—'} color="red"    subtitle="Moyenne nationale" />
            <KpiCard label="Emploi moyen"    value={stats?.emploi_moyen ? `${stats.emploi_moyen}%` : '—'} color="green"  />
            <KpiCard label="Zones critiques" value={stats?.distribution?.critique}                        color="red"    subtitle="NEET ≥ 60%" />
            <KpiCard label="Zones élevées"   value={stats?.distribution?.eleve}                           color="orange" subtitle="NEET 40–60%" />
          </>
        )}
      </div>

      {/* Carte + scatter */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Carte NEET par commune</h3>
          <SenegalMap geojsonUrl="/geojson/communes.geojson" data={carteData} valueKey="value" height="380px" />
          <div className="flex items-center gap-4 mt-3 text-xs text-neutral-500">
            {[{ color: '#10b981', label: '< 20%' }, { color: '#f59e0b', label: '20–40%' }, { color: '#f97316', label: '40–60%' }, { color: '#ef4444', label: '> 60%' }].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full" style={{ background: l.color }} />{l.label}
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2">
          <BaseChart title="Corrélation NEET ↔ Emploi" options={scatterOption} loading={sl} height="420px" />
        </div>
      </div>

      {/* Top NEET + Emploi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <BaseChart title="Top 20 — Taux NEET élevé"  options={topNeetOption}  loading={sl} height="320px" />
        <BaseChart title="Top 20 — Taux emploi élevé" options={topEmploiOption} loading={sl} height="320px" />
      </div>

      {/* NEET par région */}
      <div className="mb-6">
        <BaseChart title="NEET et Emploi moyens par région" options={regionOption} loading={sl} height="320px" />
      </div>

      {/* Tableau */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-700">Détail par commune ({stats?.total || 0} communes)</h3>
        </div>
        {sl ? <TableSkeleton rows={10} /> : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-100 sticky top-0">
                <tr>
                  {['Commune', 'Département', 'Région', 'Taux NEET', 'Taux Emploi', 'Urgence'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-neutral-500 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50">
                {(stats?.toutes_communes || []).map((m, i) => (
                  <tr key={i} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-neutral-800">{m.commune__nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{m.commune__departement__nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{m.commune__departement__region__nom}</td>
                    <td className="px-4 py-3 font-mono text-sm font-semibold"
                        style={{ color: m.taux_neet >= 60 ? '#ef4444' : m.taux_neet >= 40 ? '#f97316' : '#10b981' }}>
                      {m.taux_neet}%
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-neutral-700">{m.taux_emploi}%</td>
                    <td className="px-4 py-3">
                      <span className={m.taux_neet >= 60 ? 'badge badge-red' : m.taux_neet >= 40 ? 'badge badge-orange' : 'badge badge-green'}>
                        {m.taux_neet >= 60 ? 'CRITIQUE' : m.taux_neet >= 40 ? 'ÉLEVÉ' : 'OK'}
                      </span>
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
