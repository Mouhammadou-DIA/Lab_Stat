import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Download, FileSpreadsheet } from 'lucide-react'
import { Layout } from '../components/layout/Layout'
import { BaseChart, PALETTE } from '../components/charts/BaseChart'
import { FilterBar, FilterSelect } from '../components/ui/FilterBar'
import { KpiCard } from '../components/ui/KpiCard'
import { KpiSkeleton, TableSkeleton } from '../components/ui/Skeleton'
import { SenegalMap } from '../components/maps/SenegalMap'
import { useFilters } from '../hooks/useFilters'
import { exportToExcel, exportToPDF } from '../services/export'
import api from '../services/api'

const fetchStats = (url, params) => api.get(url, { params }).then(r => r.data)

export default function Offres() {
  const { t } = useTranslation()
  const { filters, setFilter, resetFilters, activeCount } = useFilters({})
  const [page, setPage] = useState(1)

  const { data: stats,   isLoading: sl } = useQuery({ queryKey: ['stats-offres', filters],    queryFn: () => fetchStats('/stats/offres/', filters) })
  const { data: tableau, isLoading: tl } = useQuery({ queryKey: ['offres-tableau', filters, page], queryFn: () => fetchStats('/offres/', { ...filters, page }) })
  const { data: domaines } = useQuery({ queryKey: ['domaines'], queryFn: () => fetchStats('/domaines/', { page_size: 100 }) })

  const domaineOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend:  { bottom: 0, type: 'scroll', textStyle: { fontSize: 10 } },
    series: [{
      type: 'pie', radius: ['40%', '65%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      data: (stats?.par_domaine || []).map(d => ({ name: d.domaine__nom, value: d.total })),
    }],
  }

  const produitOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [{
      type: 'pie', radius: '65%',
      label: { formatter: '{b}\n{d}%', fontSize: 11 },
      data: (stats?.par_produit || []).map(d => ({ name: d.produit || 'Non précisé', value: d.total })),
    }],
  }

  const dureeOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis:   { type: 'category', data: (stats?.par_duree || []).map(d => d.duree || 'Non précisé'), axisLabel: { fontSize: 11 } },
    yAxis:   { type: 'value' },
    series: [{
      type: 'bar',
      data: (stats?.par_duree || []).map(d => d.total),
      itemStyle: { borderRadius: [4, 4, 0, 0], color: PALETTE[1] },
      label: { show: true, position: 'top', fontSize: 11 },
    }],
  }

  const regionOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis:   { type: 'value' },
    yAxis:   {
      type: 'category',
      data: (stats?.par_region || []).map(d => d.commune__departement__region__nom || 'Non précisé'),
      axisLabel: { fontSize: 10 },
    },
    series: [{
      type: 'bar',
      data: (stats?.par_region || []).map(d => d.total),
      itemStyle: { borderRadius: [0, 4, 4, 0], color: PALETTE[2] },
      label: { show: true, position: 'right', fontSize: 10 },
    }],
  }

  const carteData = (stats?.par_commune || []).map(d => ({
    id_commune: d.commune__id_commune,
    name:       d.commune__nom,
    value:      d.total,
  }))

  const handleExportExcel = () => exportToExcel(
    (tableau?.results || []).map(o => ({
      'Code offre':     o.code_offre,
      'Intitulé':       o.intitule,
      'Établissement':  o.etablissement?.nom,
      'Domaine':        o.domaine?.nom,
      'Filière':        o.filiere?.nom,
      'Durée':          o.duree,
      'Coût (FCFA)':    o.cout,
      'Produit':        o.produit,
      'Commune':        o.commune?.nom,
    })),
    'offres_3fpt'
  )

  const handleExportPDF = () => exportToPDF(
    ['Code', 'Intitulé', 'Établissement', 'Domaine', 'Durée', 'Coût', 'Produit'],
    (tableau?.results || []).map(o => [
      o.code_offre || '—', o.intitule || '—', o.etablissement?.nom || '—',
      o.domaine?.nom || '—', o.duree || '—',
      o.cout ? `${Number(o.cout).toLocaleString('fr-FR')} FCFA` : '—',
      o.produit || '—',
    ]),
    'Offres de formation disponibles', 'offres_3fpt'
  )

  return (
    <Layout title={t('pages.offres_title')} subtitle={`${stats?.total?.toLocaleString('fr-FR') || '—'} offres`}>

      <FilterBar onReset={resetFilters} activeCount={activeCount}>
        <FilterSelect label={t('common.domaine')} value={filters.domaine}
          onChange={v => { setFilter('domaine', v); setPage(1) }}
          options={(domaines?.results || []).map(d => ({ value: d.id_dom, label: d.nom }))} />
        <FilterSelect label="Produit" value={filters.produit}
          onChange={v => { setFilter('produit', v); setPage(1) }}
          options={['BFI', 'GFEOP', 'FDI', 'GFEFPT'].map(v => ({ value: v, label: v }))} />
        <div className="flex gap-2 ml-auto self-end">
          <button onClick={handleExportExcel} className="btn-secondary text-xs"><FileSpreadsheet size={14} /> Excel</button>
          <button onClick={handleExportPDF}   className="btn-secondary text-xs"><Download size={14} /> PDF</button>
        </div>
      </FilterBar>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {sl ? Array(4).fill(0).map((_, i) => <KpiSkeleton key={i} />) : (
          <>
            <KpiCard label="Total offres"    value={stats?.total?.toLocaleString('fr-FR')} color="green" />
            <KpiCard label="Établissements"  value={stats?.par_etablissement?.length || 0} color="blue" />
            <KpiCard label="Domaines"        value={stats?.par_domaine?.length || 0}       color="purple" />
            <KpiCard label="Coût moyen"
              value={stats?.cout_par_domaine?.length
                ? `${Math.round(stats.cout_par_domaine.reduce((s, d) => s + d.cout_moyen, 0) / stats.cout_par_domaine.length).toLocaleString('fr-FR')} F`
                : '—'}
              color="orange" />
          </>
        )}
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <BaseChart title="Offres par domaine"           options={domaineOption} loading={sl} height="300px" />
        <BaseChart title="Répartition par produit"      options={produitOption} loading={sl} height="300px" />
        <BaseChart title="Durée des formations"         options={dureeOption}   loading={sl} height="300px" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Offres par commune</h3>
          <SenegalMap geojsonUrl="/geojson/communes.geojson" data={carteData} valueKey="value" height="360px" />
        </div>
        <div className="lg:col-span-2">
          <BaseChart title="Offres par région" options={regionOption} loading={sl} height="400px" />
        </div>
      </div>

      {/* Top établissements */}
      <div className="card p-5 mb-6">
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">Top 15 établissements</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {(stats?.par_etablissement || []).map((e, i) => (
            <div key={i} className="flex items-center justify-between py-2 px-3 bg-neutral-50 rounded-md">
              <span className="text-sm text-neutral-700 truncate max-w-[200px]">{e.etablissement__nom}</span>
              <span className="badge badge-green ml-2 flex-shrink-0">{e.total}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tableau */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-700">
            Catalogue — page {page} / {Math.ceil((tableau?.count || 0) / 50)}
          </h3>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={!tableau?.previous} className="btn-secondary text-xs px-3 py-1.5">Préc.</button>
            <button onClick={() => setPage(p => p + 1)} disabled={!tableau?.next} className="btn-secondary text-xs px-3 py-1.5">Suiv.</button>
          </div>
        </div>
        {tl ? <TableSkeleton rows={10} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-100">
                <tr>
                  {['Code', 'Intitulé', 'Établissement', 'Domaine', 'Filière', 'Durée', 'Coût (FCFA)', 'Produit'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-neutral-500 px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50">
                {(tableau?.results || []).map((o, i) => (
                  <tr key={i} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-neutral-500">{o.code_offre}</td>
                    <td className="px-4 py-3 text-neutral-800 max-w-[220px] truncate font-medium">{o.intitule}</td>
                    <td className="px-4 py-3 text-neutral-600 max-w-[180px] truncate">{o.etablissement?.nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{o.domaine?.nom}</td>
                    <td className="px-4 py-3 text-neutral-600">{o.filiere?.nom}</td>
                    <td className="px-4 py-3 text-neutral-500">{o.duree}</td>
                    <td className="px-4 py-3 text-neutral-700 font-mono text-xs">{o.cout ? Number(o.cout).toLocaleString('fr-FR') : '—'}</td>
                    <td className="px-4 py-3"><span className="badge badge-orange">{o.produit || '—'}</span></td>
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
