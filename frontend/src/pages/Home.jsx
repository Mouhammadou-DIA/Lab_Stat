import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info, X, ChevronRight } from 'lucide-react'
import api from '../services/api'

const C = {
  muted: '#64748b',
  text: '#334155',
  heading: '#0f172a',
  border: '#e2e8f0',
  slab: '#f8fafc',
  track: '#e2e8f0',
  primary: '#1e3a8a',
  cyan: '#0891b2',
  violet: '#7c3aed',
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
function SenegalMap({ marcheParRegion, selectedRegion, onSelectRegion }) {
  const mapRef   = useRef(null)
  const mapObj   = useRef(null)
  const layerRef = useRef(null)
  const [geoData, setGeoData] = useState(null)

  // ── Étape 1 : initialiser la carte + charger le GeoJSON ──────────────────────
  useEffect(() => {
    if (mapObj.current) return
    const L = window.L
    if (!L) { console.error('Leaflet non chargé'); return }

    const map = L.map(mapRef.current, {
      center: [14.5, -14.5], zoom: 6,
      zoomControl: true, attributionControl: false,
    })
    // Fond de carte CartoDB clair (pas de labels, propre)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd', maxZoom: 19,
    }).addTo(map)

    mapObj.current = map

    // Charger le GeoJSON immédiatement après init
    fetch('/geojson/regions.geojson')
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status} — ${r.url}`); return r.json() })
      .then(data => setGeoData(data))
      .catch(e => console.error('GeoJSON regions:', e))
  }, [])

  // ── Étape 2 : dessiner/mettre à jour les marqueurs ───────────────────────────
  useEffect(() => {
    const L = window.L
    if (!L || !mapObj.current || !geoData) return

    if (layerRef.current) { layerRef.current.remove(); layerRef.current = null }

    const getNEET = (nom) => {
      const r = marcheParRegion.find(m =>
        (m['commune__departement__region__nom'] || m.region || '').toLowerCase() === nom.toLowerCase()
      )
      return r?.neet_moyen ?? null
    }

    const getColor = (neet) => {
      if (neet == null) return '#94a3b8'
      if (neet < 0.25)  return '#059669'
      if (neet < 0.40)  return '#0284c7'
      if (neet < 0.60)  return '#d97706'
      return '#e11d48'
    }

    const layer = L.geoJSON(geoData, {
      pointToLayer: (feature, latlng) => {
        const nom = feature.properties.name || ''
        const neet = getNEET(nom)
        const isSel = selectedRegion === nom
        const base  = 8 + Math.min((feature.properties.nb_communes || 20) / 5, 14)
        return L.circleMarker(latlng, {
          radius:      isSel ? base + 5 : base,
          fillColor:   isSel ? '#1e3a8a' : getColor(neet),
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
          <div style="font-family:DM Sans,sans-serif;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 14px;min-width:160px;box-shadow:0 4px 20px rgba(15,23,42,0.12)">
            <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:6px">${nom}</div>
            <div style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:.05em">Taux NEET</div>
            <div style="font-size:20px;font-weight:700;color:${nc};margin-top:2px">${pct}</div>
            <div style="font-size:10px;color:#94a3b8;margin-top:4px">${feature.properties.nb_communes || '—'} communes · Cliquez pour analyser</div>
          </div>
        `, { sticky: true, className: 'leaflet-custom-tooltip', opacity: 1 })
        lyr.on('click', () => onSelectRegion(nom))
        lyr.on('mouseover', () => { if (selectedRegion !== nom) lyr.setStyle({ fillOpacity: 1, weight: 3 }) })
        lyr.on('mouseout',  () => { if (selectedRegion !== nom) lyr.setStyle({ fillOpacity: 0.88, weight: 2 }) })
      }
    })

    layer.addTo(mapObj.current)
    layerRef.current = layer

    if (!selectedRegion) {
      // Initial load: fit tout le Sénégal
      try { mapObj.current.fitBounds(layer.getBounds(), { padding: [30, 30] }) } catch (_) {}
    } else {
      // Sélection : centrer sur la région choisie sans changer le zoom global
      const feat = geoData.features.find(f => f.properties.name === selectedRegion)
      if (feat) {
        const [lng, lat] = feat.geometry.coordinates
        mapObj.current.setView([lat, lng], Math.max(mapObj.current.getZoom(), 7), { animate: true, duration: 0.5 })
      }
    }
  }, [geoData, marcheParRegion, selectedRegion])

  return (
    <>
      <div ref={mapRef} style={{ height: 420, borderRadius: '0 0 12px 12px' }} />
      <style>{`
        .leaflet-custom-tooltip { background: transparent !important; border: none !important; box-shadow: none !important; }
        .leaflet-tooltip-top::before { display: none !important; }
        .leaflet-control-zoom a { background: #fff !important; color: #334155 !important; border-color: #e2e8f0 !important; }
        .leaflet-control-zoom { border: 1px solid #e2e8f0 !important; border-radius: 8px !important; overflow: hidden; box-shadow: 0 2px 8px rgba(15,23,42,0.08) !important; }
      `}</style>
    </>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function Home() {
  const navigate = useNavigate()

  const [kpis,         setKpis]       = useState(null)
  const [marcheNat,    setMarcheNat]  = useState(null)
  const [selected,     setSelected]   = useState(null)
  const [loading,      setLoading]    = useState(true)
  const [loadingReg,   setLoadingReg] = useState(false)
  const [regionData,   setRegionData] = useState(null)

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
  const neetColor = (v) => v == null ? C.muted : v > 40 ? '#e11d48' : v > 25 ? '#0284c7' : '#059669'

  // Top régions classées par NEET
  const topRegions = [...marcheParRegion]
    .sort((a, b) => (b.neet_moyen || 0) - (a.neet_moyen || 0))
    .slice(0, 8)

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }} className="fade-in">

      {/* Bannière */}
      <div style={{ background: 'linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)', border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, boxShadow: '0 1px 3px rgba(15,23,42,0.06)' }}>
        <div>
          <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: C.heading }}>
            {selected ? `Région de ${selected}` : 'Vue nationale — Sénégal'}
          </div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>
            {selected ? 'Sélectionnée · cliquez sur Détail pour une analyse complète' : '14 régions · 46 départements · 558 communes'}
          </div>
        </div>
        {selected && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-secondary" onClick={() => { setSelected(null); setRegionData(null) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <X size={14} /> Désélectionner
            </button>
            <button className="btn-primary" onClick={() => navigate(`/territoire?region=${encodeURIComponent(selected)}`)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              Analyser {selected} <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14 }}>
        <KpiCard
          label="Demandes" color="c-orange"
          value={kpis?.total_demandes?.toLocaleString('fr')}
          sub="apprenants enregistrés" loading={loading}
          tooltip="Nombre total de demandes de formation enregistrées dans la base 3FPT"
        />
        <KpiCard
          label="Offres" color="c-teal"
          value={kpis?.total_offres?.toLocaleString('fr')}
          sub="formations actives" loading={loading}
          tooltip="Nombre d'offres de formation proposées par les établissements agréés"
        />
        <KpiCard
          label="Établissements" color="c-purple"
          value={kpis?.total_etablissements?.toLocaleString('fr')}
          sub="centres agréés" loading={loading}
          tooltip="Centres de formation professionnelle répertoriés par le 3FPT"
        />
        <KpiCard
          label="Taux NEET moyen" color="c-red"
          value={kpis?.taux_neet_moyen != null ? `${(kpis.taux_neet_moyen * 100).toFixed(1)}%` : '—'}
          sub="jeunes inactifs 15–34 ans" loading={loading}
          badge={kpis?.taux_neet_moyen > 0.35 ? 'Zone critique' : 'Modéré'}
          badgeColor={kpis?.taux_neet_moyen > 0.35 ? '#e11d48' : '#0284c7'}
          tooltip="NEET = Not in Education, Employment or Training. Jeunes ni en emploi, ni en formation. Indicateur clé de vulnérabilité."
        />
        <KpiCard
          label="Communes couvertes" color="c-green"
          value={kpis?.communes_avec_offre?.toLocaleString('fr')}
          sub={`sur ${kpis?.total_communes || 558}`} loading={loading}
          tooltip="Communes disposant d'au moins une offre de formation à proximité"
        />
      </div>

      {/* Carte + panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 18 }}>

        {/* Carte Leaflet */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="dot d-teal" />
              Carte des Régions — Intensité NEET
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {[
                { color: '#059669', label: '<25%' },
                { color: '#0284c7', label: '25–40%' },
                { color: '#d97706', label: '40–60%' },
                { color: '#e11d48', label: '>60%' },
                { color: '#1e3a8a', label: 'Sélection' },
              ].map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: C.muted }}>
                  <div style={{ width: 8, height: 8, background: l.color, borderRadius: 2 }} />
                  {l.label}
                </div>
              ))}
            </div>
          </div>
          {loading ? (
            <Skeleton h={420} />
          ) : (
            <SenegalMap
              marcheParRegion={marcheParRegion}
              selectedRegion={selected}
              onSelectRegion={handleSelectRegion}
            />
          )}
        </div>

        {/* Panel région */}
        {!selected ? (
          <div className="card">
            <div className="card-header">
              <div className="card-title"><span className="dot d-orange" />Régions — Sélectionnez pour analyser</div>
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
                <div className="card-title"><span className="dot d-red" />Marché du travail</div>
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
                          <div className="alert-box">Zone critique — intervention prioritaire requise</div>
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
                        <div className="bar-num">{(d.count || 0).toLocaleString('fr')}</div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Adéquation */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-green" />Adéquation offre / demande</div>
                <Tooltip text="Rapport entre le nombre d'offres de formation disponibles et la demande exprimée">
                  <Info size={12} style={{ color: C.muted, cursor: 'help' }} />
                </Tooltip>
              </div>
              <div className="card-body">
                {loadingReg ? <Skeleton h={80} /> : regionData ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ textAlign: 'center', padding: 14, background: C.slab, borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: C.violet }}>
                        {regionData.demandes?.total?.toLocaleString('fr') || '—'}
                      </div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Demandes</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 14, background: C.slab, borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: C.cyan }}>
                        {regionData.offres?.total?.toLocaleString('fr') || '—'}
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
              Classement des régions prioritaires
              <Tooltip text="Régions classées par taux NEET décroissant. Ce classement guide l'allocation des ressources de formation.">
                <Info size={12} style={{ color: C.cyan, marginLeft: 4, cursor: 'help' }} />
              </Tooltip>
            </div>
            <span style={{ fontSize: 11, color: C.muted }}>Par taux NEET décroissant</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: C.slab }}>
                  {['Rang', 'Région', 'Taux NEET', 'Communes', 'Risque', 'Action'].map(h => (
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
                  const label = nPct == null ? '—' : nPct > 40 ? 'Critique' : nPct > 25 ? 'Modéré' : 'Faible'
                  return (
                    <tr key={i}
                      style={{ borderBottom: `1px solid ${C.border}`, cursor: 'pointer', transition: 'background 0.15s', background: selected === nom ? 'rgba(30, 58, 138, 0.06)' : 'transparent' }}
                      onClick={() => handleSelectRegion(nom)}
                      onMouseEnter={e => { e.currentTarget.style.background = C.slab }}
                      onMouseLeave={e => { e.currentTarget.style.background = selected === nom ? 'rgba(30, 58, 138, 0.06)' : 'transparent' }}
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
                          Analyser <ChevronRight size={14} />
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
