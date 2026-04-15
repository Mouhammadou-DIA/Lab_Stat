import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Info, ArrowLeft, Check, Download, FileSpreadsheet, FileText, Image } from 'lucide-react'
import api from '../services/api'
import deptsGeoJson from '../data/departements.json'
import { exportToExcel, exportToPDF, exportMapToImage, exportMapToPDF } from '../services/export'

/* Échappe les caractères HTML pour éviter le XSS dans les tooltips Leaflet */
const escHtml = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const C = {
  muted:   '#8A7668',
  text:    '#3A2E24',
  heading: '#180E05',
  border:  '#DDD5C8',
  slab:    '#FAF8F5',
  track:   '#E2DDD5',
  primary: '#0C1D3A',
  cyan:    '#0D7490',
  violet:  '#5448C8',
  accent:  '#C04A12',
}

// ── Tooltip ───────────────────────────────────────────────────────────────────
function Tooltip({ text, children }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div style={{
          position: 'absolute', bottom: '120%', left: '50%', transform: 'translateX(-50%)',
          background: '#fff', border: `1px solid ${C.border}`, borderRadius: 8,
          padding: '8px 12px', fontSize: 11, color: C.text,
          zIndex: 9999, boxShadow: '0 8px 30px rgba(15,23,42,0.12)',
          maxWidth: 260, whiteSpace: 'normal', lineHeight: 1.5,
        }}>
          {text}
          <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: `5px solid ${C.border}` }} />
        </div>
      )}
    </div>
  )
}

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6, marginBottom: 6 }} />
}

function ExportMenu({ onExcel, onPDF, onPNG, style = {} }) {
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
        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: busy ? 'wait' : 'pointer', border: `1px solid ${C.border}`, background: C.slab, color: busy ? C.cyan : C.muted, transition: 'all 0.15s' }}
        onMouseEnter={e => { if (!busy) { e.currentTarget.style.borderColor = C.cyan; e.currentTarget.style.color = C.cyan } }}
        onMouseLeave={e => { if (!open && !busy) { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.muted } }}
      >
        <Download size={13} /> {busy ? busyLabel : 'Exporter'}
      </button>
      {open && !busy && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 9998 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'fixed', top: menuPos.top, right: menuPos.right, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, boxShadow: '0 8px 30px rgba(15,23,42,0.15)', zIndex: 9999, minWidth: 170, overflow: 'hidden' }}>
            {onExcel && (
              <button onClick={() => run(onExcel, 'Excel…')}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 14px', fontSize: 12, cursor: 'pointer', border: 'none', background: 'transparent', color: C.text, transition: 'background 0.12s', textAlign: 'left' }}
                onMouseEnter={e => { e.currentTarget.style.background = C.slab }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                <FileSpreadsheet size={14} style={{ color: '#059669' }} /> Excel (.xlsx)
              </button>
            )}
            {onPDF && (
              <button onClick={() => run(onPDF, 'PDF…')}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 14px', fontSize: 12, cursor: 'pointer', border: 'none', background: 'transparent', color: C.text, transition: 'background 0.12s', textAlign: 'left' }}
                onMouseEnter={e => { e.currentTarget.style.background = C.slab }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                <FileText size={14} style={{ color: '#e11d48' }} /> PDF (.pdf)
              </button>
            )}
            {onPNG && (
              <button onClick={() => run(onPNG, 'Image…')}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 14px', fontSize: 12, cursor: 'pointer', border: 'none', background: 'transparent', color: C.text, transition: 'background 0.12s', textAlign: 'left' }}
                onMouseEnter={e => { e.currentTarget.style.background = C.slab }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                <Image size={14} style={{ color: '#0891b2' }} /> Image (.png)
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ── Carte Leaflet département ─────────────────────────────────────────────────
function DeptMap({ regionNom, selectedDept, onSelectDept, containerRef }) {
  const mapRef   = useRef(null)
  const mapObj   = useRef(null)
  const layerRef = useRef(null)

  // ── Étape 1 : init carte (une seule fois) ────────────────────────────────────
  useEffect(() => {
    if (mapObj.current) return
    const L = window.L
    if (!L) { console.error('Leaflet non chargé'); return }

    const map = L.map(mapRef.current, {
      center: [14.5, -14.5], zoom: 6, zoomControl: true, attributionControl: false,
    })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd', maxZoom: 19, crossOrigin: 'anonymous',
    }).addTo(map)
    mapObj.current = map
  }, [])

  // ── Étape 2 : filtrer et dessiner les marqueurs ───────────────────────────────
  useEffect(() => {
    const L = window.L
    if (!L || !mapObj.current || !regionNom) return

    if (layerRef.current) { layerRef.current.remove(); layerRef.current = null }

    const features = deptsGeoJson.features.filter(f =>
      (f.properties.region || '').toLowerCase().includes(regionNom.toLowerCase())
    )
    if (!features.length) return

    const layer = L.geoJSON({ ...deptsGeoJson, features }, {
      pointToLayer: (f, latlng) => {
        const nom   = f.properties.name || ''
        const isSel = selectedDept === nom
        return L.circleMarker(latlng, {
          radius:      isSel ? 14 : 10,
          fillColor:   isSel ? '#1e3a8a' : '#0891b2',
          fillOpacity: 0.88,
          color:       '#ffffff',
          weight:      isSel ? 3 : 2,
          opacity:     1,
        })
      },
      onEachFeature: (f, lyr) => {
        const nom = f.properties.name || ''
        lyr.bindTooltip(`
          <div style="font-family:Plus Jakarta Sans,sans-serif;background:#fff;border:1px solid #DDD5C8;border-radius:10px;padding:8px 12px;box-shadow:0 4px 16px rgba(24,14,5,0.10)">
            <div style="font-weight:700;color:#180E05;font-size:12px">${escHtml(nom)}</div>
            <div style="font-size:10px;color:#8A7668;margin-top:2px">${escHtml(String(f.properties.nb_communes || '—'))} communes</div>
          </div>
        `, { sticky: true, className: 'leaflet-custom-tooltip', opacity: 1 })
        lyr.on('click', () => onSelectDept(nom))
        lyr.on('mouseover', () => { if (selectedDept !== nom) lyr.setStyle({ fillOpacity: 1, weight: 3 }) })
        lyr.on('mouseout',  () => { if (selectedDept !== nom) lyr.setStyle({ fillOpacity: 0.88, weight: 2 }) })
      }
    })

    layer.addTo(mapObj.current)
    layerRef.current = layer

    if (!selectedDept) {
      try { mapObj.current.fitBounds(layer.getBounds(), { padding: [30, 30] }) } catch (_) {}
    } else {
      const feat = features.find(f => f.properties.name === selectedDept)
      if (feat) {
        const [lng, lat] = feat.geometry.coordinates
        mapObj.current.setView([lat, lng], Math.max(mapObj.current.getZoom(), 9), { animate: true, duration: 0.5 })
      }
    }
  }, [regionNom, selectedDept])

  return (
    <>
      <div ref={(el) => { mapRef.current = el; if (containerRef) containerRef.current = el }} style={{ height: 300, borderRadius: '0 0 12px 12px' }} />
      <style>{`
        .leaflet-custom-tooltip { background: transparent !important; border: none !important; box-shadow: none !important; }
        .leaflet-tooltip-top::before { display: none !important; }
        .leaflet-control-zoom a { background: #fff !important; color: #334155 !important; border-color: #e2e8f0 !important; }
        .leaflet-control-zoom { border: 1px solid #e2e8f0 !important; border-radius: 8px !important; overflow: hidden; box-shadow: 0 2px 8px rgba(15,23,42,0.08) !important; }
      `}</style>
    </>
  )
}

// ── Graphique barres ──────────────────────────────────────────────────────────
function BarChart({ data, keyLabel, keyValue, color = '#6b7ff0' }) {
  if (!data?.length) return <div style={{ fontSize: 12, color: C.muted, fontStyle: 'italic', padding: '8px 0' }}>Aucune donnée</div>
  const max = Math.max(...data.map(d => d[keyValue] || 0)) || 1
  return (
    <div>
      {data.slice(0, 7).map((d, i) => (
        <div key={i} className="bar-row">
          <div className="bar-label" title={d[keyLabel]}>{(d[keyLabel] || '').slice(0, 20)}</div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${Math.round((d[keyValue] || 0) / max * 100)}%`, background: color }} />
          </div>
          <div className="bar-num">{(d[keyValue] || 0).toLocaleString('de-DE')}</div>
        </div>
      ))}
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function Territoire() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const regionParam = searchParams.get('region') || ''
  const deptParam   = searchParams.get('departement') || ''

  const [regions,     setRegions]   = useState([])
  const [depts,       setDepts]     = useState([])
  const [communes,    setCommunes]  = useState([])
  const [selReg,      setSelReg]    = useState(regionParam)
  const [selDep,      setSelDep]    = useState(deptParam)
  const [selCom,      setSelCom]    = useState(null)

  const [statsReg,    setStatsReg]  = useState(null)
  const [statsDep,    setStatsDep]  = useState(null)
  const [statsCom,    setStatsCom]  = useState(null)

  const [loadReg,     setLoadReg]   = useState(false)
  const [loadDep,     setLoadDep]   = useState(false)
  const [loadCom,     setLoadCom]   = useState(false)

  const [potReg,      setPotReg]    = useState(null)
  const deptMapContainerRef = useRef(null)

  // Charger régions
  useEffect(() => {
    api.get('/regions/?page_size=100').then(r => setRegions(r.data?.results || r.data || []))
  }, [])

  // Charger stats région
  useEffect(() => {
    if (!selReg) { setStatsReg(null); setDepts([]); setPotReg(null); return }
    setLoadReg(true); setStatsReg(null); setSelDep(''); setStatsDep(null); setSelCom(null); setStatsCom(null); setPotReg(null)
    const e = encodeURIComponent(selReg)
    Promise.all([
      api.get(`/stats/demandes/?region=${e}`),
      api.get(`/stats/offres/?region=${e}`),
      api.get(`/stats/marche/?region=${e}`),
      api.get(`/departements/?region__nom=${e}&page_size=100`),
      api.get(`/stats/potentialites/?region=${e}`),
    ]).then(([dem, off, mar, dep, pot]) => {
      setStatsReg({ demandes: dem.data, offres: off.data, marche: mar.data })
      setDepts(dep.data?.results || dep.data || [])
      setPotReg(pot.data)
    }).catch(console.error).finally(() => setLoadReg(false))
  }, [selReg])

  // Charger stats département
  useEffect(() => {
    if (!selDep) { setStatsDep(null); setCommunes([]); return }
    setLoadDep(true); setStatsDep(null); setSelCom(null); setStatsCom(null)
    const e = encodeURIComponent(selDep)
    Promise.all([
      api.get(`/stats/demandes/?departement=${e}`),
      api.get(`/stats/offres/?departement=${e}`),
      api.get(`/stats/marche/?departement=${e}`),
      api.get(`/communes/?departement__nom=${e}&page_size=200`),
    ]).then(([dem, off, mar, com]) => {
      setStatsDep({ demandes: dem.data, offres: off.data, marche: mar.data })
      setCommunes(com.data?.results || com.data || [])
    }).catch(console.error).finally(() => setLoadDep(false))
  }, [selDep])

  // Charger stats commune
  useEffect(() => {
    if (!selCom) { setStatsCom(null); return }
    setLoadCom(true)
    const e = encodeURIComponent(selCom)
    Promise.all([
      api.get(`/stats/demandes/?commune=${e}`),
      api.get(`/stats/offres/?commune=${e}`),
      api.get(`/stats/marche/?commune=${e}`),
    ]).then(([dem, off, mar]) => {
      setStatsCom({ demandes: dem.data, offres: off.data, marche: mar.data })
    }).catch(console.error).finally(() => setLoadCom(false))
  }, [selCom])

  const selectRegion = (nom) => { setSelReg(nom); setSelDep(''); setSelCom(null); setSearchParams({ region: nom }) }
  const selectDept   = (nom) => { setSelDep(nom); setSelCom(null); setSearchParams({ region: selReg, departement: nom }) }

  // ── Export handlers ───────────────────────────────────────────────────────
  const handleExcelCommunes = () => {
    const rows = communes.map(c => ({
      'Commune':     c.nom || '—',
      'Département': selDep || '—',
      'Région':      selReg || '—',
    }))
    exportToExcel(rows, `communes_${(selDep || 'territoire').replace(/\s+/g, '_').toLowerCase()}`)
  }

  const handlePDFCommunes = () => {
    const columns = ['Commune', 'Département', 'Région']
    const rows = communes.map(c => [c.nom || '—', selDep || '—', selReg || '—'])
    exportToPDF(columns, rows, `Communes — ${selDep || selReg || 'Territoire'}`, `communes_${(selDep || 'territoire').replace(/\s+/g, '_').toLowerCase()}`)
  }

  const slug = (selReg || 'senegal').replace(/\s+/g, '_').toLowerCase()
  const neetRegPct = statsReg?.marche?.taux_neet_moyen != null
    ? ((statsReg.marche.taux_neet_moyen > 1 ? statsReg.marche.taux_neet_moyen : statsReg.marche.taux_neet_moyen * 100)).toFixed(1) + '%'
    : '—'
  const emploiRegPct = statsReg?.marche?.taux_emploi_moyen != null
    ? ((statsReg.marche.taux_emploi_moyen > 1 ? statsReg.marche.taux_emploi_moyen : statsReg.marche.taux_emploi_moyen * 100)).toFixed(1) + '%'
    : '—'

  const deptMapExportOptions = {
    title:   `Carte des Départements — ${selReg || 'Sénégal'}`,
    context: selReg ? `Région : ${selReg}` : 'Vue nationale',
    stats: statsReg ? [
      { label: 'Taux NEET',         value: neetRegPct,                           accent: '#C04A12' },
      { label: 'Taux emploi',       value: emploiRegPct,                          accent: '#166534' },
      { label: 'Demandes',          value: statsReg.demandes?.total?.toLocaleString('de-DE') ?? '—', accent: '#7c3aed' },
      { label: 'Offres',            value: statsReg.offres?.total?.toLocaleString('de-DE')   ?? '—', accent: '#0D7490' },
      { label: 'Nb départements',   value: depts.length || '—',                  accent: '#0C1D3A' },
    ] : [],
  }

  const handleMapPNG = () => exportMapToImage(deptMapContainerRef.current, `carte_departements_${slug}`, deptMapExportOptions)
  const handleMapPDF = () => exportMapToPDF(deptMapContainerRef.current, `carte_departements_${slug}`, deptMapExportOptions)

  const currentStats   = statsCom || statsDep || statsReg
  const currentLabel   = selCom || selDep || selReg || 'Sénégal'
  const currentLoading = loadCom || loadDep || loadReg

  const neetVal   = currentStats?.marche?.taux_neet_moyen
  const neetPct   = neetVal != null ? (neetVal > 1 ? neetVal : neetVal * 100) : null
  const neetColor = (v) => v == null ? C.muted : v > 60 ? '#D42B48' : v > 40 ? '#C04A12' : v > 20 ? '#0D7490' : '#166534'

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }} className="fade-in">

      {/* Banner + Breadcrumb */}
      <div className="page-banner">
        <div>
          <div className="page-banner-title">
            {selCom ? selCom : selDep ? `${t('common.departement')} ${selDep}` : selReg ? `${t('common.region')} ${selReg}` : t('territoire.title')}
          </div>
          <div className="page-banner-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ cursor: 'pointer', color: selReg ? C.muted : C.accent, fontWeight: selReg ? 400 : 700 }}
              onClick={() => { setSelReg(''); setSelDep(''); setSelCom(null); setSearchParams({}) }}>
              Sénégal
            </span>
            {selReg && <>
              <span style={{ color: C.border }}>›</span>
              <span style={{ cursor: 'pointer', color: selDep ? C.muted : C.accent, fontWeight: 600 }}
                onClick={() => { setSelDep(''); setSelCom(null); setSearchParams({ region: selReg }) }}>{selReg}</span>
            </>}
            {selDep && <>
              <span style={{ color: C.border }}>›</span>
              <span style={{ cursor: 'pointer', color: selCom ? C.muted : C.accent, fontWeight: 600 }}
                onClick={() => { setSelCom(null) }}>{selDep}</span>
            </>}
            {selCom && <>
              <span style={{ color: C.border }}>›</span>
              <span style={{ color: C.heading, fontWeight: 700 }}>{selCom}</span>
            </>}
          </div>
        </div>
        <button className="btn-secondary" onClick={() => navigate('/')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} /> {t('common.back_home')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 18 }}>

        {/* Sidebar navigation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* Régions */}
          <div className="card">
            <div className="card-header"><div className="card-title"><span className="dot d-orange" />Régions</div></div>
            <div style={{ maxHeight: 250, overflowY: 'auto', padding: '6px 0' }}>
              {regions.map(r => (
                <div key={r.id} onClick={() => selectRegion(r.nom)} style={{
                  padding: '8px 14px', fontSize: 12, cursor: 'pointer',
                  fontWeight: selReg === r.nom ? 600 : 400,
                  color: selReg === r.nom ? C.primary : C.text,
                  background: selReg === r.nom ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
                  borderLeft: selReg === r.nom ? `3px solid ${C.primary}` : '3px solid transparent',
                  transition: 'all 0.15s',
                }}>
                  {r.nom}
                </div>
              ))}
            </div>
          </div>

          {/* Départements */}
          {selReg && (
            <div className="card">
              <div className="card-header"><div className="card-title"><span className="dot d-teal" />Départements</div></div>
              <div style={{ maxHeight: 200, overflowY: 'auto', padding: '6px 0' }}>
                {loadReg
                  ? Array(4).fill(0).map((_, i) => <div key={i} style={{ padding: '6px 14px' }}><Skeleton h={14} /></div>)
                  : depts.map(d => (
                    <div key={d.id} onClick={() => selectDept(d.nom)} style={{
                      padding: '7px 14px', fontSize: 12, cursor: 'pointer',
                      fontWeight: selDep === d.nom ? 600 : 400,
                      color: selDep === d.nom ? C.cyan : C.text,
                      background: selDep === d.nom ? 'rgba(8, 145, 178, 0.1)' : 'transparent',
                      borderLeft: selDep === d.nom ? `3px solid ${C.cyan}` : '3px solid transparent',
                      transition: 'all 0.15s',
                    }}>
                      {d.nom}
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {/* Communes */}
          {selDep && communes.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-purple" />Communes</div>
                <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: C.muted }}>{communes.length}</span>
              </div>
              <div style={{ maxHeight: 220, overflowY: 'auto', padding: '6px 0' }}>
                {communes.map(c => (
                  <div key={c.id_commune || c.id} onClick={() => setSelCom(c.nom)} style={{
                    padding: '6px 14px', fontSize: 11, cursor: 'pointer',
                    color: selCom === c.nom ? C.violet : C.muted,
                    background: selCom === c.nom ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                    borderLeft: selCom === c.nom ? `3px solid ${C.violet}` : '3px solid transparent',
                    transition: 'all 0.15s',
                  }}>
                    {c.nom}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Contenu principal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {!selReg ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: C.heading, marginBottom: 12 }}>{t('territoire.title')}</div>
              <p style={{ fontSize: 13, color: C.muted, maxWidth: 380, margin: '0 auto', lineHeight: 1.7 }}>
                {t('territoire.select_region')}
              </p>
            </div>
          ) : (
            <>
              {/* KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                {[
                  { label: 'Demandes', value: currentStats?.demandes?.total, color: '#7c3aed', tooltip: 'Total des demandes de formation dans ce territoire' },
                  { label: 'Offres', value: currentStats?.offres?.total, color: C.cyan, tooltip: 'Nombre d\'offres de formation disponibles' },
                  { label: 'Taux NEET', value: neetPct != null ? `${neetPct.toFixed(1)}%` : '—', color: neetColor(neetPct), tooltip: 'Part des jeunes 15-34 ans ni en emploi ni en formation' },
                  { label: 'Taux emploi', value: currentStats?.marche?.taux_emploi_moyen != null ? `${((currentStats.marche.taux_emploi_moyen > 1 ? currentStats.marche.taux_emploi_moyen : currentStats.marche.taux_emploi_moyen * 100)).toFixed(1)}%` : '—', color: C.violet, tooltip: 'Taux d\'emploi de la population active' },
                ].map((k, i) => (
                  <Tooltip key={i} text={k.tooltip}>
                    <div className="kpi-card" style={{ borderTop: `3px solid ${k.color}`, cursor: 'help', width: '100%' }}>
                      <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{k.label} <Info size={11} style={{ color: C.cyan }} aria-hidden /></div>
                      {currentLoading ? <Skeleton h={30} w="60%" /> : (
                        <div className="kpi-value" style={{ color: k.color }}>
                          {typeof k.value === 'number' ? k.value.toLocaleString('de-DE') : k.value ?? '—'}
                        </div>
                      )}
                    </div>
                  </Tooltip>
                ))}
              </div>

              {/* Titre + badge */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, color: C.heading }}>{currentLabel}</div>
                {neetPct != null && (
                  <span className="badge" style={{ background: `${neetColor(neetPct)}22`, color: neetColor(neetPct), padding: '5px 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    NEET {neetPct.toFixed(1)}% — {neetPct > 60 ? 'Zone critique' : neetPct > 40 ? 'Zone élevée' : neetPct > 20 ? 'Modéré' : <><Check size={14} strokeWidth={2.5} /> Favorable</>}
                  </span>
                )}
              </div>

              {/* Carte département */}
              {selReg && !selDep && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-teal" />Carte des départements — {selReg}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 11, color: C.muted }}>Cliquez sur un département</span>
                      <ExportMenu onPNG={handleMapPNG} onPDF={handleMapPDF} />
                    </div>
                  </div>
                  <DeptMap regionNom={selReg} selectedDept={selDep} onSelectDept={selectDept} statsData={statsReg} containerRef={deptMapContainerRef} />
                </div>
              )}

              {/* Graphiques */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

                {/* Demandes par domaine */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot d-orange" />Demandes par domaine
                      <Tooltip text="Répartition des demandes de formation par domaine de compétence">
                        <Info size={12} style={{ color: C.cyan, marginLeft: 4, cursor: 'help' }} />
                      </Tooltip>
                    </div>
                    {currentStats?.demandes?.total && (
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: C.muted, background: C.slab, border: `1px solid ${C.border}`, padding: '2px 8px', borderRadius: 10 }}>
                        {currentStats.demandes.total.toLocaleString('de-DE')}
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    {currentLoading ? Array(5).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                      <BarChart data={currentStats?.demandes?.par_domaine} keyLabel="domaine" keyValue="count" color="#7c3aed" />
                    }
                  </div>
                </div>

                {/* Genre */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot d-purple" />Répartition par genre
                      <Tooltip text="Distribution Hommes/Femmes des demandeurs de formation">
                        <Info size={12} style={{ color: C.cyan, marginLeft: 4, cursor: 'help' }} />
                      </Tooltip>
                    </div>
                  </div>
                  <div className="card-body">
                    {currentLoading ? <Skeleton h={80} /> :
                      currentStats?.demandes?.par_genre?.length ? (
                        <div>
                          {(() => {
                            const genres = currentStats.demandes.par_genre
                            const total  = genres.reduce((s, g) => s + (g.count || 0), 0) || 1
                            return genres.map((g, i) => {
                              const pct   = Math.round((g.count || 0) / total * 100)
                              const color = g.genre === 'Femme' ? '#7c3aed' : '#1e3a8a'
                              return (
                                <div key={i} style={{ marginBottom: 14 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                    <span style={{ fontSize: 12, color: C.text }}>{g.genre}</span>
                                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, color }}>
                                      {pct}% ({(g.count || 0).toLocaleString('de-DE')})
                                    </span>
                                  </div>
                                  <div style={{ height: 20, background: C.track, borderRadius: 6, overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 6, transition: 'width 0.6s', display: 'flex', alignItems: 'center', paddingLeft: 8 }}>
                                      {pct > 10 && <span style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{pct}%</span>}
                                    </div>
                                  </div>
                                </div>
                              )
                            })
                          })()}
                        </div>
                      ) : <div style={{ fontSize: 12, color: C.muted, fontStyle: 'italic' }}>Aucune donnée genre</div>
                    }
                  </div>
                </div>

                {/* Offres */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot d-teal" />Offres de formation
                      <Tooltip text="Formations disponibles dans les établissements de ce territoire">
                        <Info size={12} style={{ color: C.cyan, marginLeft: 4, cursor: 'help' }} />
                      </Tooltip>
                    </div>
                    {currentStats?.offres?.total != null && (
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: C.muted, background: C.slab, border: `1px solid ${C.border}`, padding: '2px 8px', borderRadius: 10 }}>
                        {currentStats.offres.total} offres
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    {currentLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                      <BarChart
                        data={currentStats?.offres?.par_filiere || currentStats?.offres?.par_domaine}
                        keyLabel={currentStats?.offres?.par_filiere ? 'filiere' : 'domaine'}
                        keyValue="count" color="#0891b2"
                      />
                    }
                  </div>
                </div>

                {/* Marché travail */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot d-red" />Marché du travail
                      <Tooltip text="Indicateurs clés du marché de l'emploi : NEET et taux d'emploi">
                        <Info size={12} style={{ color: C.cyan, marginLeft: 4, cursor: 'help' }} />
                      </Tooltip>
                    </div>
                  </div>
                  <div className="card-body">
                    {currentLoading ? <Skeleton h={100} /> :
                      currentStats?.marche ? (
                        <div>
                          {[
                            { label: 'Taux NEET', val: neetPct, color: neetColor(neetPct), tooltip: 'Jeunes 15-34 ans hors emploi et formation' },
                            { label: 'Taux d\'emploi', val: currentStats.marche.taux_emploi_moyen != null ? (currentStats.marche.taux_emploi_moyen > 1 ? currentStats.marche.taux_emploi_moyen : currentStats.marche.taux_emploi_moyen * 100) : null, color: '#059669', tooltip: 'Population active occupant un emploi' },
                          ].map((item, i) => item.val != null && (
                            <div key={i} style={{ marginBottom: 14 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                                <Tooltip text={item.tooltip}>
                                  <span style={{ fontSize: 12, color: C.text, cursor: 'help', display: 'inline-flex', alignItems: 'center', gap: 4 }}>{item.label} <Info size={11} style={{ color: C.cyan }} /></span>
                                </Tooltip>
                                <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: item.color, fontWeight: 700 }}>{item.val.toFixed(1)}%</span>
                              </div>
                              <div style={{ height: 8, background: C.track, borderRadius: 4, overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${Math.min(item.val * 2, 100)}%`, background: item.color, borderRadius: 4, transition: 'width 0.6s' }} />
                              </div>
                            </div>
                          ))}

                          {neetPct != null && neetPct > 40 && (
                            <div className="alert-box">{neetPct > 60 ? 'Zone critique NEET — intervention prioritaire requise' : 'Zone élevée NEET — suivi renforcé recommandé'}</div>
                          )}

                          {currentStats.marche.par_region?.[0]?.commune__departement__region__nom && (
                            <div style={{ marginTop: 10, padding: '8px 12px', background: C.slab, borderRadius: 8, border: `1px solid ${C.border}` }}>
                              <div style={{ fontSize: 10, color: C.muted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Communes couvertes</div>
                              <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 16, color: C.cyan }}>
                                {currentStats.marche.par_region[0].nb_communes || '—'}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : <div style={{ fontSize: 12, color: C.muted, fontStyle: 'italic' }}>Aucune donnée marché</div>
                    }
                  </div>
                </div>
              </div>

              {/* Données complémentaires */}
              {currentStats && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>

                  {/* Vulnérabilités */}
                  <div className="card">
                    <div className="card-header">
                      <div className="card-title"><span className="dot d-red" />Vulnérabilités</div>
                    </div>
                    <div className="card-body">
                      {currentLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                        <BarChart data={currentStats?.demandes?.par_vulnerabilite} keyLabel="vulnerabilite" keyValue="count" color="#e11d48" />
                      }
                    </div>
                  </div>

                  {/* Niveau de formation */}
                  <div className="card">
                    <div className="card-header">
                      <div className="card-title"><span className="dot d-teal" />Niveau de diplôme</div>
                    </div>
                    <div className="card-body">
                      {currentLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                        <BarChart data={currentStats?.demandes?.par_niveau} keyLabel="niv_form_dip" keyValue="count" color="#0891b2" />
                      }
                    </div>
                  </div>

                  {/* Situation professionnelle */}
                  <div className="card">
                    <div className="card-header">
                      <div className="card-title"><span className="dot d-orange" />Situation professionnelle</div>
                    </div>
                    <div className="card-body">
                      {currentLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                        <BarChart data={currentStats?.demandes?.par_situation} keyLabel="situation_professionnelle" keyValue="count" color="#f59e0b" />
                      }
                    </div>
                  </div>
                </div>
              )}

              {/* Potentialités économiques */}
              {potReg && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot" style={{ background: '#f59e0b' }} />
                      Potentialités économiques
                    </div>
                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: C.muted, background: C.slab, border: `1px solid ${C.border}`, padding: '2px 8px', borderRadius: 10 }}>
                      {potReg.total} commune{potReg.total > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="card-body">
                    {/* Secteurs dominants */}
                    {potReg.top_secteurs?.length > 0 && (
                      <div style={{ marginBottom: 18 }}>
                        <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: C.muted, fontWeight: 700, marginBottom: 10 }}>
                          Secteurs dominants
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {potReg.top_secteurs.slice(0, 14).map((s, i) => {
                            const palette = ['#f59e0b','#0891b2','#7c3aed','#059669','#e11d48','#0284c7','#9333ea','#16a34a','#d97706','#0e7490','#6d28d9','#065f46','#be123c','#1d4ed8']
                            const color = palette[i % palette.length]
                            const maxTotal = potReg.top_secteurs[0]?.total || 1
                            const pct = Math.round(s.total / maxTotal * 100)
                            return (
                              <div key={i} style={{ background: `${color}12`, border: `1px solid ${color}35`, borderRadius: 22, padding: '5px 14px', display: 'flex', alignItems: 'center', gap: 7 }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                                <span style={{ fontSize: 12, fontWeight: 600, color }}>{s.secteur}</span>
                                <span style={{ fontSize: 10, color: C.muted, fontFamily: 'DM Mono, monospace' }}>{s.total}</span>
                              </div>
                            )
                          })}
                        </div>
                        {/* Barre de fréquence top 5 */}
                        <div style={{ marginTop: 14 }}>
                          {potReg.top_secteurs.slice(0, 5).map((s, i) => {
                            const palette = ['#f59e0b','#0891b2','#7c3aed','#059669','#e11d48']
                            const color = palette[i]
                            const max = potReg.top_secteurs[0]?.total || 1
                            return (
                              <div key={i} className="bar-row">
                                <div className="bar-label" title={s.secteur}>{s.secteur.slice(0, 22)}</div>
                                <div className="bar-track">
                                  <div className="bar-fill" style={{ width: `${Math.round(s.total / max * 100)}%`, background: color }} />
                                </div>
                                <div className="bar-num">{s.total}</div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {/* Communes avec leur potentiel */}
                    {(() => {
                      const potCommunes = (potReg.toutes || []).filter(p =>
                        !selDep || (p['commune__departement__nom'] || '').toLowerCase() === selDep.toLowerCase()
                      )
                      if (!potCommunes.length) return null
                      return (
                        <div>
                          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: C.muted, fontWeight: 700, marginBottom: 10 }}>
                            {selDep ? `Communes de ${selDep}` : 'Communes — potentiel dominant'}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                            {potCommunes.slice(0, 30).map((p, i) => {
                              const secteurs = (p['potentiel_dominant'] || '').split(',').map(s => s.trim()).filter(Boolean)
                              return (
                                <div key={i} style={{ background: C.slab, border: `1px solid ${C.border}`, borderRadius: 9, padding: '9px 12px', cursor: selCom === p['commune__nom'] ? 'default' : 'pointer', borderColor: selCom === p['commune__nom'] ? C.cyan : C.border, transition: 'border-color 0.15s' }}
                                  onClick={() => setSelCom(p['commune__nom'])}
                                  onMouseEnter={e => { if (selCom !== p['commune__nom']) e.currentTarget.style.borderColor = C.cyan }}
                                  onMouseLeave={e => { if (selCom !== p['commune__nom']) e.currentTarget.style.borderColor = C.border }}
                                >
                                  <div style={{ fontSize: 12, fontWeight: 600, color: selCom === p['commune__nom'] ? C.cyan : C.heading, marginBottom: 5 }}>
                                    {p['commune__nom']}
                                  </div>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {secteurs.slice(0, 3).map((s, j) => (
                                      <span key={j} style={{ fontSize: 10, background: '#f59e0b18', color: '#92400e', border: '1px solid #f59e0b30', borderRadius: 10, padding: '1px 7px' }}>{s}</span>
                                    ))}
                                    {secteurs.length > 3 && <span style={{ fontSize: 10, color: C.muted }}>+{secteurs.length - 3}</span>}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                </div>
              )}

              {/* Tableau communes */}
              {selDep && communes.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-purple" />Communes — {selDep}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: C.muted, background: C.slab, border: `1px solid ${C.border}`, padding: '2px 8px', borderRadius: 10 }}>{communes.length} communes</span>
                      <ExportMenu onExcel={handleExcelCommunes} onPDF={handlePDFCommunes} />
                    </div>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: C.slab }}>
                          {['Commune', 'Statut', 'Action'].map(h => (
                            <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: C.muted, fontWeight: 600, borderBottom: `1px solid ${C.border}` }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {communes.slice(0, 25).map((c, i) => (
                          <tr key={i}
                            style={{ borderBottom: `1px solid ${C.border}`, cursor: 'pointer', background: selCom === c.nom ? 'rgba(99,102,241,0.08)' : 'transparent', transition: 'background 0.15s' }}
                            onClick={() => setSelCom(c.nom)}
                            onMouseEnter={e => { if (selCom !== c.nom) e.currentTarget.style.background = C.slab }}
                            onMouseLeave={e => { e.currentTarget.style.background = selCom === c.nom ? 'rgba(99,102,241,0.08)' : 'transparent' }}
                          >
                            <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: selCom === c.nom ? 600 : 400, color: selCom === c.nom ? C.violet : C.text }}>{c.nom}</td>
                            <td style={{ padding: '9px 14px' }}>
                              {selCom === c.nom
                                ? <span className="badge badge-purple">Sélectionnée</span>
                                : <span style={{ fontSize: 11, color: C.muted }}>—</span>
                              }
                            </td>
                            <td style={{ padding: '9px 14px' }}>
                              <button onClick={(e) => { e.stopPropagation(); setSelCom(c.nom) }}
                                className="btn-secondary" style={{ fontSize: 11, padding: '4px 10px' }}>
                                Analyser
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
