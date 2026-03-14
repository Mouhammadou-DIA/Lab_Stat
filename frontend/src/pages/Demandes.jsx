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

export default function Demandes() {
  const { t } = useTranslation()
  const { filters, setFilter, resetFilters, activeCount } = useFilters({})
  const [page, setPage] = useState(1)

  // Stats agrégées — toutes les données
  const { data: stats, isLoading: sl } = useQuery({
    queryKey: ['stats-demandes', filters],
    queryFn:  () => fetchStats('/stats/demandes/', filters),
  })

  // Tableau paginé
  const { data: tableau, isLoading: tl } = useQuery({
    queryKey: ['demandes-tableau', filters, page],
    queryFn:  () => fetchStats('/demandes/', { ...filters, page }),
  })

  // Référentiels filtres
  const { data: domaines } = useQuery({ queryKey: ['domaines'], queryFn: () => fetchStats('/domaines/', { page_size: 100 }) })
  const { data: regions  } = useQuery({ queryKey: ['regions'],  queryFn: () => fetchStats('/regions/',  { page_size: 50  }) })

  // ── Options ECharts ──────────────────────────────────────────────────
  const genreOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend:  { bottom: 0, type: 'scroll', textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['40%', '65%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
      data: (stats?.par_genre || []).map(d => ({ name: d.genre, value: d.total })),
    }],
  }

  const domaineOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis:   { type: 'value' },
    yAxis:   {
      type: 'category',
      data: (stats?.par_domaine || []).map(d => d.domaine__nom),
      axisLabel: { fontSize: 10, width: 130, overflow: 'truncate' },
    },
    series: [{
      type: 'bar',
      data: (stats?.par_domaine || []).map(d => d.total),
      itemStyle: { borderRadius: [0, 4, 4, 0], color: PALETTE[0] },
      label: { show: true, position: 'right', fontSize: 10, formatter: p => p.value.toLocaleString('fr-FR') },
    }],
  }

  const niveauOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [{
      type: 'pie', radius: ['35%', '60%'],
      roseType: 'radius',
      itemStyle: { borderRadius: 6 },
      label: { fontSize: 10 },
      data: (stats?.par_niveau || []).map(d => ({ name: d.niv_form, value: d.total })),
    }],
  }

  const secteurOption = {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie', radius: '65%',
      label: { formatter: '{b}\n{d}%', fontSize: 11 },
      data: (stats?.par_secteur || []).map(d => ({ name: d.secteur, value: d.total })),
    }],
  }

  const vulneOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: (stats?.par_vulnerabilite || []).map(d => d.vulnerabilite),
      axisLabel: { rotate: 30, fontSize: 10, width: 100, overflow: 'truncate' },
    },
    yAxis: { type: 'value' },
    series: [{
      type: 'bar',
      data: (stats?.par_vulnerabilite || []).map(d => d.total),
      itemStyle: { borderRadius: [4, 4, 0, 0], color: PALETTE[3] },
    }],
  }

  const sitProOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend:  { bottom: 0, type: 'scroll', textStyle: { fontSize: 10 } },
    series: [{
      type: 'pie', radius: ['40%', '65%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      data: (stats?.par_situation || []).map(d => ({ name: d.situation_professionnelle, value: d.total })),
    }],
  }

  const anneeOption = {
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: (stats?.par_annee || []).map(d => d.annee_source) },
    yAxis: { type: 'value', axisLabel: { formatter: v => v.toLocaleString('fr-FR') } },
    series: [{
      type: 'bar',
      data: (stats?.par_annee || []).map(d => d.total),
      itemStyle: { borderRadius: [4, 4, 0, 0], color: PALETTE[1] },
      label: { show: true, position: 'top', fontSize: 11, formatter: p => p.value.toLocaleString('fr-FR') },
    }],
  }

  // Carte par commune
  const carteData = (stats?.par_commune || []).map(d => ({
    id_commune: d.commune_residence__id_commune,
    name:       d.commune_residence__nom,
    value:      d.total,
  }))

  // Exports
  const handleExportExcel = () => exportToExcel(
    (tableau?.results || []).map(d => ({
      'Établissement':     d.nom_etablissement,
      'Domaine':           d.domaine?.nom,
      'Filière':           d.filiere?.nom,
      'Genre':             d.genre,
      'Nationalité':       d.nationalite,
      'Niveau formation':  d.niv_form,
      'Secteur':           d.secteur,
      'Vulnérabilité':     d.vulnerabilite,
      'Situation pro':     d.situation_professionnelle,
      'Commune résidence': d.commune_residence?.nom,
      'Région':            d.commune_residence?.departement?.region?.nom,
      'Année':             d.annee_source,
    })),
    'demandes_3fpt'
  )

  const handleExportPDF = () => exportToPDF(
    ['Établissement', 'Domaine', 'Filière', 'Genre', 'Niveau', 'Région', 'Année'],
    (tableau?.results || []).map(d => [
      d.nom_etablissement || '—', d.domaine?.nom || '—', d.filiere?.nom || '—',
      d.genre || '—', d.niv_form || '—',
      d.commune_residence?.departement?.region?.nom || '—', d.annee_source || '—',
    ]),
    'Analyse des demandes de formation', 'demandes_3fpt'
  )

  return (
    <Layout title={t('pages.demandes_title')} subtitle={`${stats?.total?.toLocaleString('fr-FR') || '—'} demandes`}>

      {/* Filtres */}
      <FilterBar onReset={resetFilters} activeCount={activeCount}>
        <FilterSelect label={t('common.domaine')} value={filters.domaine}
          onChange={v => { setFilter('domaine', v); setPage(1) }}
          options={(domaines?.results || []).map(d => ({ value: d.id_dom, label: d.nom }))} />
        <FilterSelect label={t('common.genre')} value={filters.genre}
          onChange={v => { setFilter('genre', v); setPage(1) }}
          options={[{ value: 'Femme', label: 'Femme' }, { value: 'Homme', label: 'Homme' }]} />
        <FilterSelect label="Niveau" value={filters.niv_form}
          onChange={v => { setFilter('niv_form', v); setPage(1) }}
          options={['CAP', 'BEP', 'BT', 'BTS', 'Licence', 'TP', 'Attestation'].map(v => ({ value: v, label: v }))} />
        <FilterSelect label="Secteur" value={filters.secteur}
          onChange={v => { setFilter('secteur', v); setPage(1) }}
          options={['Primaire', 'Secondaire', 'Tertiaire', 'Artisanat', 'Santé'].map(v => ({ value: v, label: v }))} />
        <FilterSelect label="Région" value={filters.region}
          onChange={v => { setFilter('region', v); setPage(1) }}
          options={(regions?.results || []).map(r => ({ value: r.id, label: r.nom }))} />
        <FilterSelect label="Année" value={filters.annee_source}
          onChange={v => { setFilter('annee_source', v); setPage(1) }}
          options={['2023', '2024', '2025'].map(v => ({ value: v, label: v }))} />
        <div className="flex gap-2 ml-auto self-end">
          <button onClick={handleExportExcel} className="btn-secondary text-xs"><FileSpreadsheet size={14} /> Excel</button>
          <button onClick={handleExportPDF}   className="btn-secondary text-xs"><Download size={14} /> PDF</button>
        </div>
      </FilterBar>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {sl ? Array(4).fill(0).map((_, i) => <KpiSkeleton key={i} />) : (
          <>
            <KpiCard label="Total"   value={stats?.total?.toLocaleString('fr-FR')} color="blue" />
            <KpiCard label="Femmes"  value={stats?.par_genre?.find(g => g.genre === 'Femme')?.total?.toLocaleString('fr-FR') || '0'} color="purple" />
            <KpiCard label="Hommes"  value={stats?.par_genre?.find(g => g.genre === 'Homme')?.total?.toLocaleString('fr-FR') || '0'} color="blue" />
            <KpiCard label="Domaines couverts" value={stats?.par_domaine?.length || 0} color="green" />
          </>
        )}
      </div>

      {/* Graphiques ligne 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <BaseChart title="Répartition par genre"   options={genreOption}   loading={sl} height="280px" />
        <BaseChart title="Top 15 domaines"         options={domaineOption} loading={sl} height="280px" />
      </div>

      {/* Graphiques ligne 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <BaseChart title="Niveau de formation"      options={niveauOption}  loading={sl} height="280px" />
        <BaseChart title="Secteur économique"       options={secteurOption} loading={sl} height="280px" />
        <BaseChart title="Situation professionnelle" options={sitProOption} loading={sl} height="280px" />
      </div>

      {/* Graphiques ligne 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <BaseChart title="Évolution par année"  options={anneeOption} loading={sl} height="250px" />
        <BaseChart title="Profil vulnérabilité" options={vulneOption} loading={sl} height="250px" />
      </div>

      {/* Carte + régions */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Demandes par commune de résidence</h3>
          <SenegalMap geojsonUrl="/geojson/communes.geojson" data={carteData} valueKey="value" height="360px" />
        </div>
        <div className="lg:col-span-2 card p-5 overflow-y-auto max-h-[400px]">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Demandes par région</h3>
          {(stats?.par_region || []).map((r, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-neutral-50 last:border-0">
              <span className="text-sm text-neutral-700">{r.commune_residence__departement__region__nom || 'Non précisé'}</span>
              <span className="badge badge-blue">{r.total?.toLocaleString('fr-FR')}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tableau paginé */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-700">
            Liste — page {page} / {Math.ceil((tableau?.count || 0) / 50)}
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
                  {['Établissement', 'Domaine', 'Filière', 'Genre', 'Niveau', 'Secteur', 'Région', 'Année'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-neutral-500 px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50">
                {(tableau?.results || []).map((d, i) => (
                  <tr key={i} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3 text-neutral-800 max-w-[200px] truncate">{d.nom_etablissement || '—'}</td>
                    <td className="px-4 py-3 text-neutral-600">{d.domaine?.nom || '—'}</td>
                    <td className="px-4 py-3 text-neutral-600">{d.filiere?.nom || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={d.genre === 'Femme' ? 'badge badge-blue' : 'badge badge-green'}>{d.genre || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-neutral-600 font-mono text-xs">{d.niv_form || '—'}</td>
                    <td className="px-4 py-3 text-neutral-600">{d.secteur || '—'}</td>
                    <td className="px-4 py-3 text-neutral-600">{d.commune_residence?.departement?.region?.nom || '—'}</td>
                    <td className="px-4 py-3 text-neutral-500 font-mono text-xs">{d.annee_source || '—'}</td>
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
