import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendingDown, ArrowDownUp, Check, Crosshair, Download, FileSpreadsheet, FileText, Search } from 'lucide-react'
import api from '../services/api'
import { exportToExcel, exportToPDF } from '../services/export'

const M = {
  muted:   '#8A7668',
  text:    '#3A2E24',
  heading: '#180E05',
  border:  '#DDD5C8',
  slab:    '#FAF8F5',
  track:   '#E2DDD5',
  primary: '#0C1D3A',
  cyan:    '#0D7490',
  accent:  '#C04A12',
}

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6 }} />
}

function ExportMenu({ onExcel, onPDF, style = {}, labels }) {
  const [open, setOpen]           = useState(false)
  const [busy, setBusy]           = useState(false)
  const [busyLabel, setBusyLabel] = useState('')
  const [menuPos, setMenuPos]     = useState({ top: 0, right: 0 })
  const btnRef                    = useRef(null)

  const toggle = () => {
    if (busy) return
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect()
      setMenuPos({ top: r.bottom + 6, right: window.innerWidth - r.right })
    }
    setOpen(o => !o)
  }

  const run = async (fn, label) => {
    setOpen(false)
    setBusy(true); setBusyLabel(label)
    try { await fn() } finally { setBusy(false); setBusyLabel('') }
  }

  return (
    <div style={{ position: 'relative', ...style }}>
      <button ref={btnRef} onClick={toggle} disabled={busy}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: busy ? 'wait' : 'pointer', border: `1px solid ${M.border}`, background: M.slab, color: busy ? M.cyan : M.muted, transition: 'all 0.15s' }}
        onMouseEnter={e => { if (!busy) { e.currentTarget.style.borderColor = M.cyan; e.currentTarget.style.color = M.cyan } }}
        onMouseLeave={e => { if (!open && !busy) { e.currentTarget.style.borderColor = M.border; e.currentTarget.style.color = M.muted } }}
      >
        <Download size={13} /> {busy ? busyLabel : labels.export}
      </button>
      {open && !busy && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 9998 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'fixed', top: menuPos.top, right: menuPos.right, background: '#fff', border: `1px solid ${M.border}`, borderRadius: 10, boxShadow: '0 8px 30px rgba(15,23,42,0.15)', zIndex: 9999, minWidth: 170, overflow: 'hidden' }}>
            {onExcel && (
              <button onClick={() => run(onExcel, labels.excelBusy)}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 14px', fontSize: 12, cursor: 'pointer', border: 'none', background: 'transparent', color: M.text, transition: 'background 0.12s', textAlign: 'left' }}
                onMouseEnter={e => { e.currentTarget.style.background = M.slab }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                <FileSpreadsheet size={14} style={{ color: '#059669' }} /> Excel (.xlsx)
              </button>
            )}
            {onPDF && (
              <button onClick={() => run(onPDF, labels.pdfBusy)}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 14px', fontSize: 12, cursor: 'pointer', border: 'none', background: 'transparent', color: M.text, transition: 'background 0.12s', textAlign: 'left' }}
                onMouseEnter={e => { e.currentTarget.style.background = M.slab }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                <FileText size={14} style={{ color: '#e11d48' }} /> PDF (.pdf)
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default function Matching() {
  const { t, i18n } = useTranslation()
  const numberLocale = i18n.language.startsWith('fr') ? 'fr-FR' : 'en-US'
  const [data,       setData]      = useState(null)
  const [regions,    setRegions]   = useState([])
  const [region,     setRegion]    = useState('')
  const [loading,    setLoading]   = useState(true)
  const [filter,     setFilter]    = useState('all')
  const [besoins,    setBesoins]   = useState([])
  const [besStats,   setBesStats]  = useState(null)
  const [loadBes,    setLoadBes]   = useState(false)
  const [mins,       setMins]      = useState([])
  const [minStats,   setMinStats]  = useState(null)
  const [loadMin,    setLoadMin]   = useState(false)
  const [searchMatch, setSearchMatch] = useState('')
  const [searchRecrut, setSearchRecrut] = useState('')
  const [searchMin,   setSearchMin]  = useState('')

  useEffect(() => {
    api.get('/regions/?page_size=100').then(r => setRegions(r.data?.results || r.data || []))
  }, [])

  useEffect(() => {
    setLoading(true)
    const params = region ? `?region=${encodeURIComponent(region)}` : ''
    api.get(`/stats/matching/${params}`)
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [region])

  useEffect(() => {
    setLoadBes(true)
    const p = region ? `?region=${encodeURIComponent(region)}` : ''
    Promise.all([
      api.get(`/recrutement/${p ? p + '&' : '?'}page_size=50`),
      api.get(`/stats/recrutement/${p}`),
    ])
      .then(([list, stats]) => {
        setBesoins(list.data?.results || list.data || [])
        setBesStats(stats.data)
      })
      .catch(() => { setBesoins([]); setBesStats(null) })
      .finally(() => setLoadBes(false))
  }, [region])

  useEffect(() => {
    setLoadMin(true)
    const p = region ? `?region=${encodeURIComponent(region)}` : ''
    Promise.all([
      api.get(`/ministere/${p ? p + '&' : '?'}page_size=50`),
      api.get(`/stats/ministere/${p}`),
    ])
      .then(([list, stats]) => {
        setMins(list.data?.results || list.data || [])
        setMinStats(stats.data)
      })
      .catch(() => { setMins([]); setMinStats(null) })
      .finally(() => setLoadMin(false))
  }, [region])

  const gaps     = data?.gaps || []
  const tensions = data?.tensions || []
  const adequate = data?.adequate || []

  const allItems = [
    ...gaps.map(g     => ({ ...g, type: 'gap'     })),
    ...tensions.map(t => ({ ...t, type: 'tension' })),
    ...adequate.map(a => ({ ...a, type: 'adequate'})),
  ]

  const filtered = allItems.filter(i => {
    const matchesType = filter === 'all' || i.type === filter
    const term = searchMatch.toLowerCase()
    const matchesSearch = !searchMatch || 
      (i.filiere || '').toLowerCase().includes(term) || 
      (i.domaine || '').toLowerCase().includes(term)
    return matchesType && matchesSearch
  })

  const filteredBesoins = besoins.filter(b => {
    if (!searchRecrut) return true
    const term = searchRecrut.toLowerCase()
    return (b.intitule_poste || '').toLowerCase().includes(term) ||
           (b.entreprise || '').toLowerCase().includes(term) ||
           (b.filiere || '').toLowerCase().includes(term) ||
           (b.secteur || '').toLowerCase().includes(term)
  })

  const filteredMins = mins.filter(m => {
    if (!searchMin) return true
    const term = searchMin.toLowerCase()
    return (m.branche_activite || '').toLowerCase().includes(term) ||
           (m.region || '').toLowerCase().includes(term) ||
           (m.annee || '').toString().includes(term)
  })

  const typeConfig = {
    gap:      { label: t('matching.type_deficit'),  color: '#D42B48', bg: 'rgba(212,43,72,0.07)',  Icon: TrendingDown, badge: 'badge-alert', desc: t('matching.desc_deficit') },
    tension:  { label: t('matching.type_tension'),  color: '#0D7490', bg: 'rgba(13,116,144,0.09)', Icon: ArrowDownUp,  badge: 'badge-warn',  desc: t('matching.desc_tension') },
    adequate: { label: t('matching.type_adequate'), color: '#166534', bg: 'rgba(22,101,52,0.09)',  Icon: Check,        badge: 'badge-ok',    desc: t('matching.desc_adequate') },
  }

  // ── Export handlers ───────────────────────────────────────────────────────
  const handleExcelMatching = () => {
    const rows = filtered.map(item => ({
      [t('common.filiere')]:      item.filiere || item.domaine || '—',
      [t('common.domaine')]:      item.domaine || '—',
      [t('kpi.demandes')]:        item.demande ?? '—',
      [t('kpi.offres')]:          item.offre ?? '—',
      'Ratio (%)':    item.offre && item.demande ? parseFloat((item.offre / item.demande * 100).toFixed(0)) : '—',
      [t('common.type')]: typeConfig[item.type]?.label || item.type,
    }))
    exportToExcel(rows, 'matching_formation_emploi')
  }

  const handlePDFMatching = () => {
    const columns = [t('common.filiere'), t('common.domaine'), t('kpi.demandes'), t('kpi.offres'), 'Ratio (%)', t('common.type')]
    const rows = filtered.map(item => [
      item.filiere || item.domaine || '—',
      item.domaine || '—',
      item.demande?.toLocaleString(numberLocale) ?? '—',
      item.offre?.toLocaleString(numberLocale) ?? '—',
      item.offre && item.demande ? `${(item.offre / item.demande * 100).toFixed(0)}%` : '—',
      typeConfig[item.type]?.label || item.type,
    ])
    exportToPDF(columns, rows, t('matching.title'), 'matching_formation_emploi')
  }

  const handleExcelRecrutement = () => {
    const rows = besoins.map(b => ({
      [t('matching.col_postes')]: b.intitule_poste || '—',
      [t('matching.col_entreprise')]: b.entreprise || '—',
      [t('common.filiere')]: b.filiere || '—',
      [t('common.sector')]:        b.secteur || '—',
      [t('common.nb_posts')]:      b.nbr_postes ?? '—',
      [t('matching.contract')]:   b.type_contrat || '—',
      [t('matching.salaire_min_label')]:    b.salaire_min ?? '—',
      [t('matching.salaire_max_label')]:    b.salaire_max ?? '—',
      [t('matching.col_priorite')]: b.priorite || '—',
    }))
    exportToExcel(rows, 'besoins_recrutement')
  }

  const handlePDFRecrutement = () => {
    const columns = [t('matching.col_postes'), t('matching.col_entreprise'), t('common.nb_posts'), t('matching.contract'), t('matching.col_priorite')]
    const rows = besoins.map(b => [
      b.intitule_poste || '—',
      b.entreprise || '—',
      b.nbr_postes?.toString() ?? '—',
      b.type_contrat || '—',
      b.priorite || '—',
    ])
    exportToPDF(columns, rows, t('matching.recrutement_title'), 'besoins_recrutement')
  }

  const handleExcelMinistere = () => {
    const rows = mins.map(m => ({
      [t('matching.min_col_branche')]: m.branche_activite || '—',
      [t('matching.min_col_emplois')]: m.emplois_generes ?? '—',
      [t('common.region')]: m.region || region || '—',
      [t('common.annee')]: m.annee ?? '—',
    }))
    exportToExcel(rows, 'base_ministere')
  }

  const handlePDFMinistere = () => {
    const columns = [
      t('matching.min_col_branche'),
      t('matching.min_col_emplois'),
      t('common.region'),
      t('common.annee'),
    ]
    const rows = mins.map(m => ([
      m.branche_activite || '—',
      m.emplois_generes?.toString() ?? '—',
      m.region || region || '—',
      m.annee?.toString() ?? '—',
    ]))
    exportToPDF(columns, rows, t('matching.ministere_title'), 'base_ministere')
  }

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* En-tête */}
      <div className="page-banner fade-in">
        <div>
          <div className="page-banner-title">{t('matching.title')}</div>
          <div className="page-banner-sub">{t('matching.sub')}</div>
        </div>
        <select className="custom-select" value={region} onChange={e => setRegion(e.target.value)}>
          <option value="">{t('common.all_senegal')}</option>
          {regions.map(r => <option key={r.id} value={r.nom}>{r.nom}</option>)}
        </select>
      </div>

      {/* Résumé KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        {[
          { label: t('matching.score_global'),   value: data?.score_adequation != null ? `${data.score_adequation}%` : '—', color: M.primary, sub: t('matching.sub_score') },
          { label: t('matching.deficit_count'),  value: gaps.length,     color: '#D42B48', sub: t('matching.sub_deficit') },
          { label: t('matching.tension_count'),  value: tensions.length, color: '#0D7490', sub: t('matching.sub_tension') },
          { label: t('matching.adequate_count'), value: adequate.length, color: '#166534', sub: t('matching.sub_adequate') },
        ].map((k, i) => (
          <div key={i} className="kpi-card" style={{ borderTop: `3px solid ${k.color}` }}>
            <div className="kpi-label">{k.label}</div>
            {loading ? <Skeleton h={32} w="50%" /> : (
              <div className="kpi-value" style={{ color: k.color }}>{k.value}</div>
            )}
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Graphique adéquation */}
      {data?.score_adequation != null && !loading && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="dot d-green" />{t('matching.score_global')}</div>
            <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: data.score_adequation >= 70 ? '#059669' : data.score_adequation >= 40 ? '#0284c7' : '#e11d48', fontWeight: 700 }}>
              {data.score_adequation}%
            </span>
          </div>
          <div className="card-body">
            <div style={{ height: 14, background: M.track, borderRadius: 8, overflow: 'hidden', marginBottom: 12 }}>
              <div style={{
                height: '100%',
                width: `${data.score_adequation}%`,
                background: `linear-gradient(90deg, #e11d48 0%, #0284c7 45%, #059669 100%)`,
                borderRadius: 8,
                transition: 'width 0.8s ease',
              }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 8 }}>
              {Object.entries(typeConfig).map(([type, cfg]) => (
                <div key={type} style={{ background: cfg.bg, border: `1px solid ${cfg.color}33`, borderRadius: 10, padding: '12px 14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontFamily: 'DM Serif Display, serif', color: cfg.color }}>
                    {type === 'gap' ? gaps.length : type === 'tension' ? tensions.length : adequate.length}
                  </div>
                  <div style={{ fontSize: 11, color: cfg.color, fontWeight: 600, marginTop: 2 }}>{cfg.label}s</div>
                  <div style={{ fontSize: 10, color: M.muted, marginTop: 2 }}>{cfg.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filtres */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: M.muted }}>{t('common.show')}</span>
        {[
          { val: 'all',      label: t('matching.filter_all') },
          { val: 'gap',      label: t('matching.filter_deficit') },
          { val: 'tension',  label: t('matching.filter_tension') },
          { val: 'adequate', label: t('matching.filter_adequate') },
        ].map(f => (
          <button key={f.val} onClick={() => setFilter(f.val)}
            style={{
              padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid',
              borderColor: filter === f.val ? M.primary : M.border,
              background: filter === f.val ? 'rgba(12, 29, 58, 0.1)' : M.slab,
              color: filter === f.val ? M.primary : M.muted,
              transition: 'all 0.2s',
            }}
          >
            {f.label}
          </button>
        ))}
        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 11, color: M.muted, marginLeft: 'auto' }}>
          {t('matching.fields_count', { count: filtered.length })}
        </span>
      </div>

      {/* Table matching */}
      <div className="card">
        <div className="card-header">
          <div className="card-title"><span className="dot d-teal" />{t('common.filiere')}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder={t('common.search', 'Rechercher...')}
                value={searchMatch}
                onChange={(e) => setSearchMatch(e.target.value)}
                style={{ padding: '6px 12px 6px 30px', fontSize: 11, borderRadius: 8, border: `1px solid ${M.border}`, background: M.slab, outline: 'none' }}
              />
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: M.muted }} />
            </div>
            {!loading && filtered.length > 0 && (
              <ExportMenu
                onExcel={handleExcelMatching}
                onPDF={handlePDFMatching}
                labels={{ export: t('common.export'), excelBusy: t('common.excel_busy'), pdfBusy: t('common.pdf_busy') }}
              />
            )}
          </div>
        </div>
        {loading ? (
          <div style={{ padding: 20 }}>{Array(6).fill(0).map((_, i) => <Skeleton key={i} h={42} style={{ marginBottom: 8 }} />)}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: M.muted }}>
            {t('matching.no_data_endpoint')}
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '8px 18px', background: M.slab, borderBottom: `1px solid ${M.border}` }}>
              {[t('common.filiere'), t('kpi.demandes'), t('kpi.offres'), 'Ratio', t('common.risk')].map(h => (
                <div key={h} style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: M.muted, fontWeight: 600 }}>{h}</div>
              ))}
            </div>
            {filtered.map((item, i) => {
              const cfg   = typeConfig[item.type]
              const IconC = cfg.Icon
              const ratio = item.offre && item.demande ? (item.offre / item.demande * 100).toFixed(0) : null
              return (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '12px 18px', borderBottom: `1px solid ${M.border}`, transition: 'background 0.15s', alignItems: 'center' }}
                  onMouseEnter={e => { e.currentTarget.style.background = M.slab }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: M.heading }}>{item.filiere || item.domaine || '—'}</div>
                    {item.domaine && item.filiere && <div style={{ fontSize: 11, color: M.muted, marginTop: 2 }}>{item.domaine}</div>}
                  </div>
                  <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: '#7c3aed', fontWeight: 600 }}>
                    {item.demande?.toLocaleString(numberLocale) ?? '—'}
                  </div>
                  <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: M.cyan, fontWeight: 600 }}>
                    {item.offre?.toLocaleString(numberLocale) ?? '—'}
                  </div>
                  <div>
                    {ratio != null && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 6, background: M.track, borderRadius: 4, overflow: 'hidden', maxWidth: 60 }}>
                          <div style={{ height: '100%', width: `${Math.min(parseInt(ratio), 100)}%`, background: cfg.color, borderRadius: 4 }} />
                        </div>
                        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 11, color: cfg.color }}>{ratio}%</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <IconC size={16} style={{ color: cfg.color, flexShrink: 0 }} />
                    <div>
                      <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
                      <div style={{ fontSize: 10, color: M.muted, marginTop: 2 }}>{cfg.desc}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>

      {/* Base ministère */}
      {(loadMin || mins.length > 0 || minStats) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* KPIs ministère */}
          {(minStats || loadMin) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
              {[
                { label: t('matching.min_total_label'),      value: minStats?.total,        color: '#0ea5e9', sub: t('matching.min_sub') },
                { label: t('matching.min_total_emplois_label'), value: minStats?.total_emplois, color: M.primary, sub: t('matching.min_total_emplois_label') },
                { label: t('matching.min_regions_label'), value: minStats?.par_region?.length ?? 0, color: '#059669', sub: t('matching.min_regions_label') },
                { label: t('matching.min_branches_label'), value: minStats?.par_branche?.length ?? 0, color: M.cyan, sub: t('matching.min_branches_label') },
              ].map((k, i) => (
                <div key={i} className="kpi-card" style={{ borderTop: `3px solid ${k.color}` }}>
                  <div className="kpi-label">{k.label}</div>
                  {loadMin ? <Skeleton h={28} w="50%" /> : (
                    <div className="kpi-value" style={{ color: k.color }}>
                      {typeof k.value === 'number' ? k.value.toLocaleString(numberLocale) : (k.value ?? '—')}
                    </div>
                  )}
                  <div className="kpi-sub">{k.sub}</div>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <div className="card-title"><span className="dot d-teal" />{t('matching.ministere_title')}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder={t('common.search', 'Rechercher...')}
                    value={searchMin}
                    onChange={(e) => setSearchMin(e.target.value)}
                    style={{ padding: '6px 12px 6px 30px', fontSize: 11, borderRadius: 8, border: `1px solid ${M.border}`, background: M.slab, outline: 'none' }}
                  />
                  <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: M.muted }} />
                </div>
                {minStats && (
                  <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: M.muted, background: M.slab, border: `1px solid ${M.border}`, padding: '2px 8px', borderRadius: 10 }}>
                    {t('matching.min_total_emplois_text', { count: minStats.total_emplois || 0 })}
                  </span>
                )}
                {!loadMin && mins.length > 0 && (
                  <ExportMenu
                    onExcel={handleExcelMinistere}
                    onPDF={handlePDFMinistere}
                    labels={{ export: t('common.export'), excelBusy: t('common.excel_busy'), pdfBusy: t('common.pdf_busy') }}
                  />
                )}
              </div>
            </div>

            {loadMin ? (
              <div style={{ padding: 16 }}>{Array(4).fill(0).map((_, i) => <Skeleton key={i} h={36} style={{ marginBottom: 6 }} />)}</div>
            ) : (
              <>
                {/* Graphiques branche + région */}
                {minStats && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, padding: '14px 18px', borderBottom: `1px solid ${M.border}` }}>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: M.muted, fontWeight: 700, marginBottom: 10 }}>{t('matching.min_par_branche_title')}</div>
                      {minStats.par_branche?.slice(0, 6).map((s, i) => {
                        const max = minStats.par_branche[0]?.total_emplois || 1
                        return (
                          <div key={i} className="bar-row">
                            <div className="bar-label" title={s.branche_activite}>{(s.branche_activite || '').slice(0, 20)}</div>
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${Math.round(s.total_emplois / max * 100)}%`, background: '#0ea5e9' }} />
                            </div>
                            <div className="bar-num">{s.total_emplois}</div>
                          </div>
                        )
                      })}
                    </div>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: M.muted, fontWeight: 700, marginBottom: 10 }}>{t('matching.min_par_region_title')}</div>
                      {minStats.par_region?.slice(0, 6).map((s, i) => {
                        const max = minStats.par_region[0]?.total_emplois || 1
                        return (
                          <div key={i} className="bar-row">
                            <div className="bar-label" title={s.region}>{(s.region || '').slice(0, 20)}</div>
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${Math.round(s.total_emplois / max * 100)}%`, background: M.cyan }} />
                            </div>
                            <div className="bar-num">{s.total_emplois}</div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Tableau détail */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '8px 18px', background: M.slab, borderBottom: `1px solid ${M.border}` }}>
                  {[t('matching.min_col_branche'), t('matching.min_col_emplois'), t('common.region'), t('common.annee')].map(h => (
                    <div key={h} style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: M.muted, fontWeight: 600 }}>{h}</div>
                  ))}
                </div>
                {filteredMins.map((m, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '10px 18px', borderBottom: `1px solid ${M.border}`, alignItems: 'center', transition: 'background 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = M.slab }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <div style={{ fontSize: 12, color: M.text }}>{m.branche_activite || '—'}</div>
                    <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: '#0ea5e9', fontWeight: 700 }}>{m.emplois_generes ?? '—'}</div>
                    <div style={{ fontSize: 12, color: M.text }}>{m.region || region || '—'}</div>
                    <div style={{ fontSize: 12, color: M.text }}>{m.annee ?? '—'}</div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* Besoins en recrutement */}
      {(loadBes || besoins.length > 0 || besStats) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* KPIs recrutement */}
          {(besStats || loadBes) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
              {[
                { label: t('matching.besoins_label'),      value: besStats?.total,        color: '#7c3aed', sub: t('matching.recrutement_sub') },
                { label: t('matching.postes_label'),       value: besStats?.total_postes, color: M.primary, sub: t('matching.postes_label') },
                { label: t('matching.salaire_min_label'),  value: besStats?.salaire_moyen_min ? `${Math.round(besStats.salaire_moyen_min / 1000)}k FCFA` : '—', color: '#059669', sub: t('matching.salaire_min_label') },
                { label: t('matching.salaire_max_label'),  value: besStats?.salaire_moyen_max ? `${Math.round(besStats.salaire_moyen_max / 1000)}k FCFA` : '—', color: M.cyan,    sub: t('matching.salaire_max_label') },
              ].map((k, i) => (
                <div key={i} className="kpi-card" style={{ borderTop: `3px solid ${k.color}` }}>
                  <div className="kpi-label">{k.label}</div>
                  {loadBes ? <Skeleton h={28} w="50%" /> : (
                    <div className="kpi-value" style={{ color: k.color }}>
                      {typeof k.value === 'number' ? k.value.toLocaleString(numberLocale) : (k.value ?? '—')}
                    </div>
                  )}
                  <div className="kpi-sub">{k.sub}</div>
                </div>
              ))}
            </div>
          )}

          {/* Graphiques + liste */}
          <div className="card">
            <div className="card-header">
              <div className="card-title"><span className="dot d-purple" />{t('matching.recrutement_title')}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder={t('common.search', 'Rechercher...')}
                    value={searchRecrut}
                    onChange={(e) => setSearchRecrut(e.target.value)}
                    style={{ padding: '6px 12px 6px 30px', fontSize: 11, borderRadius: 8, border: `1px solid ${M.border}`, background: M.slab, outline: 'none' }}
                  />
                  <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: M.muted }} />
                </div>
                {besStats && (
                  <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: M.muted, background: M.slab, border: `1px solid ${M.border}`, padding: '2px 8px', borderRadius: 10 }}>
                    {t('matching.postes_count', { count: besStats.total_postes })}
                  </span>
                )}
                {!loadBes && besoins.length > 0 && (
                  <ExportMenu
                    onExcel={handleExcelRecrutement}
                    onPDF={handlePDFRecrutement}
                    labels={{ export: t('common.export'), excelBusy: t('common.excel_busy'), pdfBusy: t('common.pdf_busy') }}
                  />
                )}
              </div>
            </div>

            {loadBes ? (
              <div style={{ padding: 16 }}>{Array(4).fill(0).map((_, i) => <Skeleton key={i} h={36} style={{ marginBottom: 6 }} />)}</div>
            ) : (
              <>
                {/* Graphiques secteur + filière */}
                {besStats && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, padding: '14px 18px', borderBottom: `1px solid ${M.border}` }}>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: M.muted, fontWeight: 700, marginBottom: 10 }}>{t('matching.par_secteur_title')}</div>
                      {besStats.par_secteur?.slice(0, 6).map((s, i) => {
                        const max = besStats.par_secteur[0]?.total_postes || 1
                        return (
                          <div key={i} className="bar-row">
                            <div className="bar-label" title={s.secteur}>{(s.secteur || '').slice(0, 20)}</div>
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${Math.round(s.total_postes / max * 100)}%`, background: '#7c3aed' }} />
                            </div>
                            <div className="bar-num">{s.total_postes}</div>
                          </div>
                        )
                      })}
                    </div>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: M.muted, fontWeight: 700, marginBottom: 10 }}>{t('matching.par_filiere_title')}</div>
                      {besStats.par_filiere?.slice(0, 6).map((f, i) => {
                        const max = besStats.par_filiere[0]?.total_postes || 1
                        return (
                          <div key={i} className="bar-row">
                            <div className="bar-label" title={f.filiere}>{(f.filiere || '').slice(0, 20)}</div>
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${Math.round(f.total_postes / max * 100)}%`, background: M.cyan }} />
                            </div>
                            <div className="bar-num">{f.total_postes}</div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Priorités + contrats */}
                {besStats && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, padding: '14px 18px', borderBottom: `1px solid ${M.border}` }}>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: M.muted, fontWeight: 700, marginBottom: 10 }}>{t('matching.priorites_title')}</div>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {besStats.par_priorite?.map((p, i) => {
                          const col = p.priorite === 'Haute' ? '#e11d48' : p.priorite === 'Moyenne' ? '#0284c7' : '#059669'
                          return (
                            <div key={i} style={{ background: `${col}12`, border: `1px solid ${col}35`, borderRadius: 20, padding: '5px 14px', textAlign: 'center' }}>
                              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'DM Mono, monospace', color: col }}>{p.count}</div>
                              <div style={{ fontSize: 10, color: col, fontWeight: 600 }}>{p.priorite}</div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: M.muted, fontWeight: 700, marginBottom: 10 }}>{t('matching.contrats_title')}</div>
                      {besStats.par_contrat?.map((c, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: `1px solid ${M.border}`, fontSize: 12 }}>
                          <span style={{ color: M.text }}>{c.type_contrat}</span>
                          <span style={{ fontFamily: 'DM Mono, monospace', color: M.cyan, fontWeight: 600 }}>{c.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tableau détail */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '8px 18px', background: M.slab, borderBottom: `1px solid ${M.border}` }}>
                  {[t('matching.detail_title'), t('matching.col_entreprise'), t('matching.col_postes'), t('matching.contract'), t('matching.col_priorite')].map(h => (
                    <div key={h} style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: M.muted, fontWeight: 600 }}>{h}</div>
                  ))}
                </div>
                {filteredBesoins.map((b, i) => {
                  const prioriteColor = b.priorite === 'Haute' ? '#e11d48' : b.priorite === 'Moyenne' ? '#0284c7' : '#059669'
                  return (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '10px 18px', borderBottom: `1px solid ${M.border}`, alignItems: 'center', transition: 'background 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = M.slab }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: M.heading }}>{b.intitule_poste || '—'}</div>
                        <div style={{ fontSize: 11, color: M.muted, marginTop: 2 }}>{b.filiere || b.secteur || '—'}</div>
                      </div>
                      <div style={{ fontSize: 12, color: M.text }}>{b.entreprise || '—'}</div>
                      <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: '#7c3aed', fontWeight: 600 }}>{b.nbr_postes ?? '—'}</div>
                      <div style={{ fontSize: 11, color: M.muted }}>{b.type_contrat || '—'}</div>
                      <div>
                        <span className="badge" style={{ background: `${prioriteColor}18`, color: prioriteColor }}>
                          {b.priorite || '—'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </>
            )}
          </div>
        </div>
      )}

      {/* Recommandations */}
      {!loading && gaps.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="dot d-red" />{t('matching.priorites_title')}</div>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {gaps.slice(0, 4).map((g, i) => (
                <div key={i} style={{ background: 'rgba(225,29,72,0.06)', border: '1px solid rgba(225,29,72,0.18)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Crosshair size={18} style={{ color: '#e11d48', flexShrink: 0 }} />
                    <div style={{ fontSize: 12, fontWeight: 600, color: M.heading }}>{g.filiere || g.domaine}</div>
                  </div>
                  <div style={{ fontSize: 11, color: M.muted, lineHeight: 1.5 }}>
                    {t('matching.recommendations_text', { count: ((g.demande || 0) - (g.offre || 0)).toLocaleString(numberLocale) })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
