import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Info, X, ChevronRight, FileSpreadsheet, FileText, Image, Download } from 'lucide-react'
import api from '../services/api'
import regionsGeoJson from '../data/regions.json'
import regionsBorders from '../data/regions_borders.json'
import { exportToExcel, exportToPDF, exportMapToImage, exportMapToPDF } from '../services/export'
import { formatNumber, formatPercent } from '../utils/format'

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

// ── Tooltip composant ─────────────────────────────────────────────────────────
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
          zIndex: 1000, boxShadow: '0 8px 30px rgba(15,23,42,0.12)',
          maxWidth: 240, whiteSpace: 'normal', lineHeight: 1.5,
        }}>
          {text}
          <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: `5px solid ${C.border}` }} />
        </div>
      )}
    </div>
  )
}

// ── Export Menu ───────────────────────────────────────────────────────────────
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

// ── Skeleton ──────────────────────────────────────────────────────────────────
function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6 }} />
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color, badge, badgeColor, loading, tooltip }) {
  const content = (
    <div className={`kpi-card ${color}`} style={{ cursor: tooltip ? 'help' : 'default' }}>
      <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        {label}
        {tooltip && <Info size={12} style={{ color: C.cyan, cursor: 'help', flexShrink: 0 }} aria-hidden />}
      </div>
      {loading ? <Skeleton h={34} w="70%" /> : <div className="kpi-value">{value ?? '—'}</div>}
      <div className="kpi-sub">{sub}</div>
      {badge && !loading && (
        <span className="badge" style={{ background: `${badgeColor}22`, color: badgeColor, marginTop: 6, display: 'inline-block' }}>
          {badge}
        </span>
      )}
    </div>
  )
  if (!tooltip) return content
  return <Tooltip text={tooltip}>{content}</Tooltip>
}

// ── Carte Leaflet ─────────────────────────────────────────────────────────────
function SenegalMap({ marcheParRegion, selectedRegion, onSelectRegion, containerRef }) {
  const mapRef   = useRef(null)
  const mapObj   = useRef(null)
  const layerRef = useRef(null)

  // ── Étape 1 : initialiser la carte (une seule fois) ───────────────────────────
  useEffect(() => {
    if (mapObj.current) return
    const L = window.L
    if (!L) { console.error('Leaflet non chargé'); return }

    const map = L.map(mapRef.current, {
      center: [14.5, -14.5], zoom: 6,
      zoomControl: true, attributionControl: false,
    })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd', maxZoom: 19, crossOrigin: 'anonymous',
    }).addTo(map)
    mapObj.current = map
  }, [])

  // ── Étape 2 : dessiner polygones + marqueurs + labels ─────────────────────────
  useEffect(() => {
    const L = window.L
    if (!L || !mapObj.current) return

    // Nettoyer les couches précédentes
    if (layerRef.current) { layerRef.current.remove(); layerRef.current = null }

    const getNEET = (nom) => {
      const r = marcheParRegion.find(m =>
        (m['commune__departement__region__nom'] || m.region || '').toLowerCase() === nom.toLowerCase()
      )
      return r?.neet_moyen ?? null
    }

    const getColor = (neet) => {
      if (neet == null) return '#A89A8C'
      if (neet < 0.20)  return '#166534'
      if (neet < 0.40)  return '#0D7490'
      if (neet < 0.60)  return '#C04A12'
      return '#D42B48'
    }

    // ── Couche 1 : Polygones des régions (fond) ─────────────────────────────
    const bordersLayer = L.geoJSON(regionsBorders, {
      style: (feature) => {
        const nom  = feature.properties.name || ''
        const neet = getNEET(nom)
        const isSel = selectedRegion === nom
        return {
          fillColor:   getColor(neet),
          fillOpacity: isSel ? 0.35 : 0.18,
          color:       isSel ? '#0C1D3A' : '#8A7668',
          weight:      isSel ? 2.5 : 1,
          opacity:     isSel ? 0.8 : 0.5,
        }
      },
      onEachFeature: (feature, lyr) => {
        const nom = feature.properties.name || ''
        lyr.on('click', () => onSelectRegion(nom))
        lyr.on('mouseover', () => {
          if (selectedRegion !== nom) lyr.setStyle({ fillOpacity: 0.3, weight: 1.5 })
        })
        lyr.on('mouseout', () => {
          if (selectedRegion !== nom) lyr.setStyle({ fillOpacity: 0.18, weight: 1 })
        })
      }
    })

    // ── Couche 2 : CircleMarkers (par-dessus) ───────────────────────────────
    const markersLayer = L.geoJSON(regionsGeoJson, {
      pointToLayer: (feature, latlng) => {
        const nom  = feature.properties.name || ''
        const neet = getNEET(nom)
        const isSel = selectedRegion === nom
        const base  = 8 + Math.min((feature.properties.nb_communes || 20) / 5, 14)
        return L.circleMarker(latlng, {
          radius:      isSel ? base + 5 : base,
          fillColor:   isSel ? '#0C1D3A' : getColor(neet),
          fillOpacity: 0.88,
          color:       '#ffffff',
          weight:      isSel ? 3 : 2,
          opacity:     1,
        })
      },
      onEachFeature: (feature, lyr) => {
        const nom  = feature.properties.name || ''
        const neet = getNEET(nom)
        const pct  = neet != null ? `${(neet * 100).toFixed(1)}%` : '—'
        const nc   = getColor(neet)
        lyr.bindTooltip(`
          <div style="font-family:Plus Jakarta Sans,sans-serif;background:#fff;border:1px solid #DDD5C8;border-radius:10px;padding:10px 14px;min-width:160px;box-shadow:0 4px 20px rgba(24,14,5,0.12)">
            <div style="font-weight:700;font-size:13px;color:#180E05;margin-bottom:6px">${escHtml(nom)}</div>
            <div style="font-size:10px;color:#8A7668;text-transform:uppercase;letter-spacing:.05em">Taux NEET</div>
            <div style="font-size:20px;font-weight:700;color:${escHtml(nc)};margin-top:2px">${escHtml(pct)}</div>
            <div style="font-size:10px;color:#A89A8C;margin-top:4px">${escHtml(String(feature.properties.nb_communes || '—'))} communes</div>
          </div>
        `, { sticky: true, className: 'leaflet-custom-tooltip', opacity: 1 })
        lyr.on('click', () => onSelectRegion(nom))
        lyr.on('mouseover', () => { if (selectedRegion !== nom) lyr.setStyle({ fillOpacity: 1, weight: 3 }) })
        lyr.on('mouseout',  () => { if (selectedRegion !== nom) lyr.setStyle({ fillOpacity: 0.88, weight: 2 }) })
      }
    })

    // ── Couche 3 : Labels des régions ───────────────────────────────────────
    const labelsLayer = L.layerGroup()
    regionsGeoJson.features.forEach(feature => {
      const nom = feature.properties.name || ''
      const [lng, lat] = feature.geometry.coordinates
      const isSel = selectedRegion === nom

      const label = L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'region-label',
          html: `<div style="
            font-family: Plus Jakarta Sans, system-ui, sans-serif;
            font-size: ${isSel ? '11px' : '10px'};
            font-weight: ${isSel ? '700' : '600'};
            color: ${isSel ? '#0C1D3A' : '#3A2E24'};
            text-shadow: 1px 1px 2px rgba(255,255,255,0.9), -1px -1px 2px rgba(255,255,255,0.9), 0 0 4px rgba(255,255,255,0.8);
            white-space: nowrap;
            pointer-events: none;
            text-align: center;
          ">${escHtml(nom)}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, -14],
        }),
        interactive: false,
      })
      labelsLayer.addLayer(label)
    })

    // ── Ajouter les couches dans l'ordre ────────────────────────────────────
    const group = L.layerGroup([bordersLayer, markersLayer, labelsLayer])
    group.addTo(mapObj.current)
    layerRef.current = group

    // Zoom
    if (!selectedRegion) {
      try { mapObj.current.fitBounds(bordersLayer.getBounds(), { padding: [30, 30] }) } catch (_) {}
    } else {
      const feat = regionsGeoJson.features.find(f => f.properties.name === selectedRegion)
      if (feat) {
        const [lng, lat] = feat.geometry.coordinates
        mapObj.current.setView([lat, lng], Math.max(mapObj.current.getZoom(), 7), { animate: true, duration: 0.5 })
      }
    }
  }, [marcheParRegion, selectedRegion])

  return (
    <>
      <div ref={(el) => { mapRef.current = el; if (containerRef) containerRef.current = el }} style={{ height: 420, borderRadius: '0 0 12px 12px' }} />
      <style>{`
        .leaflet-custom-tooltip { background: transparent !important; border: none !important; box-shadow: none !important; }
        .leaflet-tooltip-top::before { display: none !important; }
        .leaflet-control-zoom a { background: #fff !important; color: #334155 !important; border-color: #e2e8f0 !important; }
        .leaflet-control-zoom { border: 1px solid #e2e8f0 !important; border-radius: 8px !important; overflow: hidden; box-shadow: 0 2px 8px rgba(15,23,42,0.08) !important; }
        .region-label { background: none !important; border: none !important; box-shadow: none !important; }
      `}</style>
    </>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function Home() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const [kpis,         setKpis]       = useState(null)
  const [marcheNat,    setMarcheNat]  = useState(null)
  const [selected,     setSelected]   = useState(null)
  const [loading,      setLoading]    = useState(true)
  const [loadingReg,   setLoadingReg] = useState(false)
  const [regionData,   setRegionData] = useState(null)
  const mapContainerRef = useRef(null)

  // Chargement national
  useEffect(() => {
    Promise.all([
      api.get('/stats/kpis/'),
      api.get('/stats/marche/'),
    ]).then(([kRes, mRes]) => {
      setKpis(kRes.data)
      setMarcheNat(mRes.data)
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  // NEET par région depuis par_region
  const marcheParRegion = marcheNat?.par_region || []

  const getNEETForRegion = (nom) => {
    const r = marcheParRegion.find(m =>
      (m['commune__departement__region__nom'] || m.region || '').toLowerCase() === nom.toLowerCase()
    )
    return r?.neet_moyen ?? null
  }

  // Sélection région
  const handleSelectRegion = async (nom) => {
    if (selected === nom) { setSelected(null); setRegionData(null); return }
    setSelected(nom)
    setLoadingReg(true)
    try {
      const [demRes, offRes, marRes] = await Promise.all([
        api.get(`/stats/demandes/?region=${encodeURIComponent(nom)}`),
        api.get(`/stats/offres/?region=${encodeURIComponent(nom)}`),
        api.get(`/stats/marche/?region=${encodeURIComponent(nom)}`),
      ])
      setRegionData({ demandes: demRes.data, offres: offRes.data, marche: marRes.data })
    } catch (e) { console.error(e) }
    finally { setLoadingReg(false) }
  }

  const neetRegion = selected ? getNEETForRegion(selected) : null
  const neetPctRegion = neetRegion != null ? (neetRegion > 1 ? neetRegion : neetRegion * 100) : null
  const neetColor = (v) => v == null ? C.muted : v > 60 ? '#D42B48' : v > 40 ? '#C04A12' : v > 20 ? '#0D7490' : '#166534'

  // Top régions classées par NEET
  const topRegions = [...marcheParRegion]
    .sort((a, b) => (b.neet_moyen || 0) - (a.neet_moyen || 0))
    .slice(0, 8)

  // ── Export handlers ───────────────────────────────────────────────────────
  const handleExcelNEET = () => {
    const rows = [...marcheParRegion]
      .sort((a, b) => (b.neet_moyen || 0) - (a.neet_moyen || 0))
      .map((r, i) => {
        const nom  = r['commune__departement__region__nom'] || r.region || '—'
        const neet = r.neet_moyen
        const nPct = neet != null ? (neet > 1 ? neet : neet * 100) : null
        const label = nPct == null ? '—' : nPct > 60 ? 'Critique' : nPct > 40 ? 'Élevé' : nPct > 20 ? 'Modéré' : 'Faible'
        return {
          'Rang':             `#${i + 1}`,
          'Région':           nom,
          'Taux NEET (%)':    nPct != null ? parseFloat(nPct.toFixed(1)) : '—',
          'Nb Communes':      r.nb_communes || '—',
          'Niveau de risque': label,
        }
      })
    exportToExcel(rows, 'classement_neet_regions')
  }

  const handlePDFNEET = () => {
    const columns = ['Rang', 'Région', 'Taux NEET (%)', 'Nb Communes', 'Niveau de risque']
    const rows = [...marcheParRegion]
      .sort((a, b) => (b.neet_moyen || 0) - (a.neet_moyen || 0))
      .map((r, i) => {
        const nom  = r['commune__departement__region__nom'] || r.region || '—'
        const neet = r.neet_moyen
        const nPct = neet != null ? (neet > 1 ? neet : neet * 100) : null
        const label = nPct == null ? '—' : nPct > 60 ? 'Critique' : nPct > 40 ? 'Élevé' : nPct > 20 ? 'Modéré' : 'Faible'
        return [`#${i + 1}`, nom, nPct != null ? `${nPct.toFixed(1)}%` : '—', r.nb_communes || '—', label]
      })
    exportToPDF(columns, rows, 'Classement NEET par Région — Sénégal', 'classement_neet_regions')
  }

  const mapExportOptions = {
    title:   selected ? `Carte NEET — ${selected}` : 'Carte NEET — Sénégal',
    context: selected ? `Région sélectionnée : ${selected}` : 'Vue nationale — toutes régions',
    stats: kpis ? [
      { label: 'NEET moyen',          value: `${(kpis.taux_neet_moyen  * 100).toFixed(1)}%`, accent: '#C04A12' },
      { label: 'Taux emploi moyen',   value: `${(kpis.taux_emploi_moyen * 100).toFixed(1)}%`, accent: '#166534' },
      { label: 'Communes critiques',  value: kpis.communes_critiques,  accent: '#D42B48' },
      { label: 'Communes élevées',    value: kpis.communes_elevees,    accent: '#C04A12' },
      { label: 'Total communes',      value: kpis.total_communes,      accent: '#0D7490' },
    ] : [],
  }

  const handleMapPNG = () => exportMapToImage(mapContainerRef.current, 'carte_neet_senegal', mapExportOptions)
  const handleMapPDF = () => exportMapToPDF(mapContainerRef.current, 'carte_neet_senegal', mapExportOptions)

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }} className="fade-in">

      {/* Bannière */}
      <div className="page-banner fade-in">
        <div>
          <div className="page-banner-title">
            {selected ? t('home.title_region', { name: selected }) : t('home.title_national')}
          </div>
          <div className="page-banner-sub">
            {selected ? t('home.sub_region') : t('home.sub_national')}
          </div>
        </div>
        {selected && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-secondary" onClick={() => { setSelected(null); setRegionData(null) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <X size={14} /> {t('common.deselect')}
            </button>
            <button className="btn-primary" onClick={() => navigate(`/territoire?region=${encodeURIComponent(selected)}`)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {t('common.analyze')} {selected} <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14 }} className="fade-in-stagger">
        <KpiCard
          label={t('kpi.demandes')} color="c-orange"
          value={formatNumber(kpis?.total_demandes)}
          sub={t('kpi.sub_demandes')} loading={loading}
          tooltip={t('kpi.demandes_tooltip')}
        />
        <KpiCard
          label={t('kpi.offres')} color="c-teal"
          value={formatNumber(kpis?.total_offres)}
          sub={t('kpi.sub_offres')} loading={loading}
          tooltip={t('kpi.offres_tooltip')}
        />
        <KpiCard
          label={t('kpi.etablissements')} color="c-purple"
          value={formatNumber(kpis?.total_etablissements)}
          sub={t('kpi.sub_etablissements')} loading={loading}
          tooltip={t('kpi.etab_tooltip')}
        />
        <KpiCard
          label={t('kpi.taux_neet_moyen')} color="c-red"
          value={formatPercent(kpis?.taux_neet_moyen)}
          sub={t('kpi.sub_neet')} loading={loading}
          badge={kpis?.taux_neet_moyen > 0.60 ? t('kpi.zone_critique') : kpis?.taux_neet_moyen > 0.40 ? 'Élevé' : t('common.moderate')}
          badgeColor={kpis?.taux_neet_moyen > 0.60 ? '#D42B48' : kpis?.taux_neet_moyen > 0.40 ? '#C04A12' : '#0D7490'}
          tooltip={t('kpi.neet_tooltip')}
        />
        <KpiCard
          label={t('kpi.communes_couvertes')} color="c-green"
          value={formatNumber(kpis?.communes_avec_offre)}
          sub={`${t('kpi.sub_communes')} ${formatNumber(kpis?.total_communes) || 558}`} loading={loading}
          tooltip={t('kpi.communes_tooltip')}
        />
      </div>

      {/* Carte + panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 18 }}>

        {/* Carte Leaflet */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="dot d-teal" />
              {t('home.map_title')}
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {[
                { color: '#166534', label: '<20%' },
                { color: '#0D7490', label: '20–40%' },
                { color: '#C04A12', label: '40–60%' },
                { color: '#D42B48', label: '>60%' },
                { color: '#0C1D3A', label: t('home.map_legend_sel') },
              ].map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: C.muted }}>
                  <div style={{ width: 8, height: 8, background: l.color, borderRadius: 2 }} />
                  {l.label}
                </div>
              ))}
              {!loading && <ExportMenu onPNG={handleMapPNG} onPDF={handleMapPDF} />}
            </div>
          </div>
          {loading ? (
            <Skeleton h={420} />
          ) : (
            <SenegalMap
              marcheParRegion={marcheParRegion}
              selectedRegion={selected}
              onSelectRegion={handleSelectRegion}
              containerRef={mapContainerRef}
            />
          )}
        </div>

        {/* Panel région */}
        {!selected ? (
          <div className="card">
            <div className="card-header">
              <div className="card-title"><span className="dot d-orange" />{t('home.regions_title')}</div>
            </div>
            <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
              {loading
                ? Array(14).fill(0).map((_, i) => <Skeleton key={i} h={52} />)
                : marcheParRegion.length > 0
                  ? [...marcheParRegion].sort((a, b) => (b.neet_moyen || 0) - (a.neet_moyen || 0)).map((r, i) => {
                    const nom  = r['commune__departement__region__nom'] || r.region || '—'
                    const neet = r.neet_moyen
                    const nPct = neet != null ? (neet > 1 ? neet : neet * 100) : null
                    const nc   = neetColor(nPct)
                    return (
                      <div key={i} onClick={() => handleSelectRegion(nom)}
                        style={{ background: C.slab, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px 13px', cursor: 'pointer', transition: 'border-color 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#0891b2' }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = C.border }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 600, color: C.heading, marginBottom: 3 }}>{nom}</div>
                        <div style={{ fontSize: 11, color: nc }}>NEET {nPct != null ? `${nPct.toFixed(1)}%` : '—'}</div>
                        <div style={{ fontSize: 10, color: C.muted }}>{r.nb_communes || ''} communes</div>
                      </div>
                    )
                  })
                  : Array(14).fill(0).map((_, i) => <Skeleton key={i} h={52} />)
              }
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* NEET région */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-red" />{t('home.marche_title')}</div>
                <Tooltip text="Indicateurs agrégés du marché du travail pour cette région">
                  <span style={{ fontSize: 11, color: C.muted, cursor: 'help', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Info size={12} /> {selected}
                  </span>
                </Tooltip>
              </div>
              <div className="card-body">
                {loadingReg ? <><Skeleton h={40} /><Skeleton h={20} w="60%" style={{ marginTop: 10 }} /></> : (
                  <>
                    {neetPctRegion != null && (
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 8 }}>
                          <Tooltip text="Part des jeunes de 15 à 34 ans n'étant ni en emploi, ni en éducation, ni en formation">
                            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 40, color: neetColor(neetPctRegion), cursor: 'help' }}>
                              {neetPctRegion.toFixed(1)}%
                            </div>
                          </Tooltip>
                          <div style={{ fontSize: 12, color: C.muted }}>Taux NEET</div>
                        </div>
                        <div style={{ height: 8, background: C.track, borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                          <div style={{ height: '100%', width: `${Math.min(neetPctRegion * 2, 100)}%`, background: neetColor(neetPctRegion), borderRadius: 4, transition: 'width 0.6s' }} />
                        </div>
                        {neetPctRegion > 40 && (
                          <div className="alert-box">{t('home.priority_action')}</div>
                        )}
                      </div>
                    )}

                    {/* Top domaines demandés */}
                    {regionData?.demandes?.par_domaine?.slice(0, 4).map((d, i) => (
                      <div key={i} className="bar-row">
                        <div className="bar-label" title={d.domaine || d.nom}>{(d.domaine || d.nom || '').slice(0, 18)}</div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${Math.round((d.count || 0) / (regionData.demandes.par_domaine[0]?.count || 1) * 100)}%`, background: C.violet }} />
                        </div>
                        <div className="bar-num">{formatNumber(d.count)}</div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Adéquation */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-green" />{t('home.adequation_title')}</div>
                <Tooltip text="Rapport entre le nombre d'offres de formation disponibles et la demande exprimée">
                  <Info size={12} style={{ color: C.muted, cursor: 'help' }} />
                </Tooltip>
              </div>
              <div className="card-body">
                {loadingReg ? <Skeleton h={80} /> : regionData ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ textAlign: 'center', padding: 14, background: C.slab, borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: C.violet }}>
                        {formatNumber(regionData.demandes?.total)}
                      </div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Demandes</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 14, background: C.slab, borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: C.cyan }}>
                        {formatNumber(regionData.offres?.total)}
                      </div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Offres</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: C.muted, textAlign: 'center', padding: 16 }}>Chargement…</div>
                )}
              </div>
            </div>

            <button className="btn-primary" onClick={() => navigate(`/territoire?region=${encodeURIComponent(selected)}`)}
              style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: 8 }}>
              Analyse complète de {selected} <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Tableau classement NEET */}
      {!loading && topRegions.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="dot d-red" />
              {t('home.ranking_title')}
              <Tooltip text="Régions classées par taux NEET décroissant. Ce classement guide l'allocation des ressources de formation.">
                <Info size={12} style={{ color: C.cyan, marginLeft: 4, cursor: 'help' }} />
              </Tooltip>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 11, color: C.muted }}>{t('home.ranking_sub')}</span>
              <ExportMenu onExcel={handleExcelNEET} onPDF={handlePDFNEET} />
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: C.slab }}>
                  {[t('home.col_rang'), t('home.col_region'), t('home.col_neet'), t('home.col_communes'), t('home.col_risk'), t('home.col_action')].map(h => (
                    <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: C.muted, fontWeight: 600, borderBottom: `1px solid ${C.border}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {topRegions.map((r, i) => {
                  const nom  = r['commune__departement__region__nom'] || r.region || '—'
                  const neet = r.neet_moyen
                  const nPct = neet != null ? (neet > 1 ? neet : neet * 100) : null
                  const nc   = neetColor(nPct)
                  const label = nPct == null ? '—' : nPct > 60 ? t('common.critical') : nPct > 40 ? 'Élevé' : nPct > 20 ? t('common.moderate') : t('common.low')
                  return (
                    <tr key={i}
                      style={{ borderBottom: `1px solid ${C.border}`, cursor: 'pointer', transition: 'background 0.15s', background: selected === nom ? 'rgba(12, 29, 58, 0.06)' : 'transparent' }}
                      onClick={() => handleSelectRegion(nom)}
                      onMouseEnter={e => { e.currentTarget.style.background = C.slab }}
                      onMouseLeave={e => { e.currentTarget.style.background = selected === nom ? 'rgba(12, 29, 58, 0.06)' : 'transparent' }}
                    >
                      <td style={{ padding: '10px 16px', fontFamily: 'DM Mono, monospace', fontSize: 12, color: C.muted }}>#{i + 1}</td>
                      <td style={{ padding: '10px 16px', fontSize: 13, fontWeight: 600, color: C.heading }}>{nom}</td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 80, height: 6, background: C.track, borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${Math.min((nPct || 0) * 2, 100)}%`, background: nc, borderRadius: 3 }} />
                          </div>
                          <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, color: nc, fontWeight: 600 }}>
                            {nPct != null ? `${nPct.toFixed(1)}%` : '—'}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 16px', fontFamily: 'DM Mono, monospace', fontSize: 12, color: C.muted }}>{r.nb_communes || '—'}</td>
                      <td style={{ padding: '10px 16px' }}>
                        <span className="badge" style={{ background: `${nc}22`, color: nc }}>{label}</span>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/territoire?region=${encodeURIComponent(nom)}`) }}
                          className="btn-secondary" style={{ fontSize: 11, padding: '5px 12px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          {t('common.analyze')} <ChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
