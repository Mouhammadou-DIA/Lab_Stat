import React from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { FileText, BookOpen, Building2, MapPin, TrendingUp, Map } from 'lucide-react'
import { Layout } from '../components/layout/Layout'
import { KpiCard } from '../components/ui/KpiCard'
import { KpiSkeleton, ChartSkeleton } from '../components/ui/Skeleton'
import { BaseChart, PALETTE } from '../components/charts/BaseChart'
import { SenegalMap } from '../components/maps/SenegalMap'
import api from '../services/api'

const fetchStats = (url) => api.get(url).then(r => r.data)

export default function Home() {
  const { t } = useTranslation()

  const { data: kpis,     isLoading: lk } = useQuery({ queryKey: ['kpis'],           queryFn: () => fetchStats('/stats/kpis/') })
  const { data: demStats, isLoading: ld } = useQuery({ queryKey: ['stats-demandes'], queryFn: () => fetchStats('/stats/demandes/') })
  const { data: marStats, isLoading: lm } = useQuery({ queryKey: ['stats-marche'],   queryFn: () => fetchStats('/stats/marche/') })

  const genreOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend:  { bottom: 0, type: 'scroll', textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['40%', '65%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
      data: (demStats?.par_genre || []).map(d => ({ name: d.genre, value: d.total })),
    }],
  }

  const domaineOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis:   { type: 'value' },
    yAxis:   {
      type: 'category',
      data: (demStats?.par_domaine || []).map(d => d.domaine__nom),
      axisLabel: { fontSize: 10, width: 130, overflow: 'truncate' },
    },
    series: [{
      type: 'bar',
      data: (demStats?.par_domaine || []).map(d => d.total),
      itemStyle: { borderRadius: [0, 4, 4, 0], color: PALETTE[0] },
      label: { show: true, position: 'right', fontSize: 10, formatter: p => p.value.toLocaleString('fr-FR') },
    }],
  }

  const neetOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} communes ({d}%)' },
    series: [{
      type: 'pie', radius: ['40%', '65%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%', fontSize: 10 },
      data: marStats?.distribution ? [
        { name: 'Critique ≥60%', value: marStats.distribution.critique, itemStyle: { color: '#ef4444' } },
        { name: 'Élevé 40-60%',  value: marStats.distribution.eleve,    itemStyle: { color: '#f97316' } },
        { name: 'Modéré 20-40%', value: marStats.distribution.modere,   itemStyle: { color: '#f59e0b' } },
        { name: 'Faible <20%',   value: marStats.distribution.faible,   itemStyle: { color: '#10b981' } },
      ] : [],
    }],
  }

  const carteData = (marStats?.toutes_communes || []).map(m => ({
    id_commune: m.commune__id_commune,
    name:       m.commune__nom,
    value:      m.taux_neet,
  }))

  return (
    <Layout title={t('pages.home_title')} subtitle={t('pages.home_subtitle')}>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {lk ? Array(6).fill(0).map((_, i) => <KpiSkeleton key={i} />) : (
          <>
            <KpiCard label={t('kpi.total_demandes')}       value={kpis?.total_demandes?.toLocaleString('fr-FR')}       icon={FileText}  color="blue"   />
            <KpiCard label={t('kpi.total_offres')}         value={kpis?.total_offres?.toLocaleString('fr-FR')}         icon={BookOpen}  color="green"  />
            <KpiCard label={t('kpi.total_etablissements')} value={kpis?.total_etablissements?.toLocaleString('fr-FR')} icon={Building2} color="purple" />
            <KpiCard label={t('kpi.total_communes')}       value={kpis?.total_communes?.toLocaleString('fr-FR')}       icon={MapPin}    color="orange" />
            <KpiCard label={t('kpi.taux_neet_moyen')}      value={kpis?.taux_neet_moyen ? `${kpis.taux_neet_moyen}%` : '—'} icon={TrendingUp} color="red" subtitle="Moyenne nationale" />
            <KpiCard label="Régions"                       value={kpis?.total_regions}                                 icon={Map}       color="blue"   />
          </>
        )}
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <BaseChart title="Répartition par genre"         options={genreOption}   loading={ld} height="280px" />
        <BaseChart title="Top 15 domaines demandés"      options={domaineOption} loading={ld} height="280px" />
        <BaseChart title="Distribution NEET par commune" options={neetOption}    loading={lm} height="280px" />
      </div>

      {/* Carte + zones prioritaires */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Taux NEET par commune</h3>
          <SenegalMap geojsonUrl="/geojson/communes.geojson" data={carteData} valueKey="value" height="380px" />
          <div className="flex items-center gap-4 mt-3 text-xs text-neutral-500">
            {[{ color: '#10b981', label: '< 20%' }, { color: '#f59e0b', label: '20–40%' }, { color: '#f97316', label: '40–60%' }, { color: '#ef4444', label: '> 60%' }].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full" style={{ background: l.color }} />
                {l.label}
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2 card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Top 8 zones prioritaires</h3>
          {lm ? <ChartSkeleton height="h-48" /> : (
            <div className="space-y-3">
              {(marStats?.top_neet || []).slice(0, 8).map((m, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="text-sm text-neutral-700 truncate">{m.commune__nom}</p>
                    <p className="text-xs text-neutral-400">{m.commune__departement__region__nom}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="w-16 bg-neutral-100 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full" style={{
                        width: `${m.taux_neet}%`,
                        background: m.taux_neet >= 60 ? '#ef4444' : '#f97316'
                      }} />
                    </div>
                    <span className="text-xs font-mono font-semibold w-10 text-right"
                          style={{ color: m.taux_neet >= 60 ? '#ef4444' : '#f97316' }}>
                      {m.taux_neet}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
