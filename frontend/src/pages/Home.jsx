import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

// ── Carte SVG Sénégal ─────────────────────────────────────────────────────────
const SVG_REGIONS = [
  { name:'Saint-Louis', lx:308, ly:118,
    d:'M100,242 L96,215 L92,180 L90,146 L91,112 L95,82 L101,56 L110,34 L124,17 L148,5 L180,0 L226,0 L285,0 L348,0 L408,0 L428,0 L428,64 L431,120 L431,165 L425,204 L412,230 L394,250 L368,263 L334,271 L298,276 L264,280 L232,282 L202,282 L172,277 L145,266 L118,252 Z' },
  { name:'Matam', lx:584, ly:163,
    d:'M428,0 L488,0 L556,0 L620,0 L664,8 L695,23 L700,42 L700,286 L675,293 L641,299 L605,297 L568,289 L533,280 L499,271 L466,261 L448,244 L438,220 L431,188 L431,162 L428,120 L428,66 Z' },
  { name:'Louga', lx:216, ly:315,
    d:'M100,242 L118,252 L145,266 L172,277 L202,282 L232,282 L264,280 L298,276 L334,271 L327,296 L319,322 L309,347 L297,365 L270,371 L245,371 L219,364 L193,352 L167,340 L142,327 L118,313 L103,298 L100,280 Z' },
  { name:'Dakar', lx:68, ly:295, sm:true,
    d:'M53,278 L66,274 L80,271 L96,275 L100,280 L100,298 L94,315 L80,322 L65,318 L54,308 L50,292 Z' },
  { name:'Thiès', lx:150, ly:354,
    d:'M100,280 L103,298 L118,313 L142,327 L167,340 L193,352 L219,364 L224,383 L216,401 L205,416 L190,424 L173,427 L154,420 L135,407 L120,392 L108,375 L100,354 L97,330 L100,313 L100,298 Z' },
  { name:'Diourbel', lx:285, ly:364,
    d:'M245,371 L270,371 L297,365 L309,347 L319,322 L327,296 L339,318 L341,344 L336,366 L322,382 L306,394 L288,399 L268,400 L248,394 L234,383 L224,371 Z' },
  { name:'Fatick', lx:126, ly:374, sm:true,
    d:'M93,315 L100,315 L100,354 L108,375 L120,392 L135,407 L154,420 L173,427 L176,386 L158,382 L138,372 L118,360 L104,343 L96,326 Z' },
  { name:'Kaolack', lx:210, ly:415, sm:true,
    d:'M173,427 L190,424 L205,416 L216,401 L224,383 L234,383 L248,394 L250,412 L242,428 L230,440 L214,447 L198,449 L183,442 L177,430 L176,415 L176,386 L173,386 Z' },
  { name:'Kaffrine', lx:355, ly:345,
    d:'M327,296 L440,296 L440,385 L250,385 L248,370 L268,368 L288,364 L306,354 L320,339 L326,318 Z' },
  { name:'Tambacounda', lx:572, ly:354,
    d:'M440,296 L700,286 L700,440 L510,440 L510,385 L440,385 Z' },
  { name:'Kédougou', lx:612, ly:510,
    d:'M510,440 L700,440 L700,580 L510,580 Z' },
  { name:'Ziguinchor', lx:113, ly:495,
    d:'M57,415 L178,415 L178,580 L104,580 L80,566 L62,547 L54,524 L52,500 L53,474 L54,448 L56,430 Z' },
  { name:'Sédhiou', lx:249, ly:496,
    d:'M178,415 L320,415 L320,580 L178,580 Z' },
  { name:'Kolda', lx:415, ly:496,
    d:'M320,415 L510,415 L510,580 L320,580 Z' },
]

function colorNEET(v) {
  if (!v) return '#1d2740'
  if (v < 0.25) return '#1e5c42'
  if (v < 0.40) return '#5c3d10'
  return '#5c1e1e'
}

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6 }} />
}

function KpiCard({ label, value, sub, color, badge, badgeColor, loading }) {
  return (
    <div className={`kpi-card ${color}`}>
      <div className="kpi-label">{label}</div>
      {loading
        ? <Skeleton h={34} w="70%" />
        : <div className="kpi-value">{value ?? '—'}</div>
      }
      <div className="kpi-sub">{sub}</div>
      {badge && !loading && (
        <span className="badge" style={{ background: `${badgeColor}22`, color: badgeColor, marginTop: 6, display: 'inline-block' }}>
          {badge}
        </span>
      )}
    </div>
  )
}

export default function Home() {
  const navigate = useNavigate()

  const [kpis,       setKpis]       = useState(null)
  const [statsNat,   setStatsNat]   = useState(null)
  const [regions,    setRegions]    = useState([])
  const [marche,     setMarche]     = useState([])
  const [selected,   setSelected]   = useState(null)   // région sélectionnée
  const [loading,    setLoading]    = useState(true)
  const [loadingReg, setLoadingReg] = useState(false)
  const [regionData, setRegionData] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const [kpiRes, regRes, marcheRes] = await Promise.all([
          api.get('/stats/kpis/'),
          api.get('/regions/?page_size=100'),
          api.get('/stats/marche/'),
        ])
        setKpis(kpiRes.data)
        setRegions(regRes.data?.results || regRes.data || [])
        setMarche(Array.isArray(marcheRes.data) ? marcheRes.data : marcheRes.data?.results || [])
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const getNEETForRegion = (regionName) => {
    const r = marche.find(m => m.region === regionName || m.nom_region === regionName)
    return r?.taux_neet_moyen ?? r?.taux_neet ?? null
  }

  const handleSelectRegion = async (nom) => {
    if (selected === nom) { setSelected(null); setRegionData(null); return }
    setSelected(nom)
    setLoadingReg(true)
    try {
      const [demRes, offRes, marcheRes] = await Promise.all([
        api.get(`/stats/demandes/?region=${encodeURIComponent(nom)}`),
        api.get(`/stats/offres/?region=${encodeURIComponent(nom)}`),
        api.get(`/stats/marche/?region=${encodeURIComponent(nom)}`),
      ])
      setRegionData({
        demandes: demRes.data,
        offres:   offRes.data,
        marche:   marcheRes.data,
      })
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingReg(false)
    }
  }

  const neet = selected ? getNEETForRegion(selected) : null

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* Bannière nationale */}
      <div style={{ background: 'linear-gradient(135deg,#1d2740 0%,#0f1a2e 100%)', border: '1px solid #2a3650', borderRadius: 12, padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: '#fff' }}>
            {selected ? `Région de ${selected}` : 'Vue nationale — Sénégal'}
          </div>
          <div style={{ fontSize: 12, color: '#6b7a99', marginTop: 3 }}>
            {selected ? 'Cliquez sur le bouton pour explorer en détail' : '14 régions · 46 départements · 558 communes'}
          </div>
        </div>
        {selected && (
          <button className="btn-primary" onClick={() => navigate(`/territoire?region=${encodeURIComponent(selected)}`)}>
            Détail complet →
          </button>
        )}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14 }}>
        <KpiCard label="Demandes de formation" value={kpis?.total_demandes?.toLocaleString('fr')} sub="apprenants enregistrés" color="c-orange" loading={loading} />
        <KpiCard label="Offres disponibles"    value={kpis?.total_offres?.toLocaleString('fr')}   sub="formations actives"      color="c-teal"   loading={loading} />
        <KpiCard label="Établissements"        value={kpis?.total_etablissements?.toLocaleString('fr')} sub="centres de formation" color="c-purple" loading={loading} />
        <KpiCard
          label="Taux NEET moyen"
          value={kpis?.taux_neet_moyen != null ? `${(kpis.taux_neet_moyen * 100).toFixed(1)}%` : '—'}
          sub="jeunes inactifs 15–34 ans"
          color="c-red"
          badge={kpis?.taux_neet_moyen > 0.35 ? 'Critique' : 'Modéré'}
          badgeColor={kpis?.taux_neet_moyen > 0.35 ? '#e05c5c' : '#e8a020'}
          loading={loading}
        />
        <KpiCard label="Communes couvertes" value={kpis?.communes_avec_offre?.toLocaleString('fr')} sub={`sur ${kpis?.total_communes || 558}`} color="c-green" loading={loading} />
      </div>

      {/* Grille principale : carte + panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 18 }}>

        {/* Carte SVG */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="dot d-teal" />
              Carte des Régions — Risque NEET
            </div>
            <div style={{ fontSize: 11, color: '#6b7a99' }}>Cliquez pour sélectionner</div>
          </div>
          <div style={{ padding: '20px', display: 'flex', justifyContent: 'center', background: '#0f1623' }}>
            <svg viewBox="0 0 700 580" style={{ maxWidth: '100%', height: 'auto' }} xmlns="http://www.w3.org/2000/svg">
              {SVG_REGIONS.map(r => {
                const neetVal = getNEETForRegion(r.name)
                const fill = selected === r.name ? '#e8a020' : colorNEET(neetVal)
                return (
                  <g key={r.name} onClick={() => handleSelectRegion(r.name)} style={{ cursor: 'pointer' }}>
                    <path
                      d={r.d}
                      fill={fill}
                      stroke="#0f1623"
                      strokeWidth={selected === r.name ? 2.5 : 1.5}
                      opacity={selected && selected !== r.name ? 0.6 : 1}
                      style={{ transition: 'all 0.2s' }}
                    />
                    <text
                      x={r.lx} y={r.ly}
                      textAnchor="middle" dominantBaseline="middle"
                      style={{
                        fontFamily: 'DM Sans, sans-serif',
                        fontSize: r.sm ? 7.5 : 10,
                        fill: selected === r.name ? '#000' : 'rgba(255,255,255,0.9)',
                        fontWeight: 600,
                        pointerEvents: 'none',
                      }}
                    >
                      {r.name}
                    </text>
                  </g>
                )
              })}
              {/* Gambie */}
              <rect x="57" y="385" width="453" height="30" rx="2" fill="#0a1020" stroke="#2a3650" strokeWidth="1" />
              <text x="283" y="403" textAnchor="middle" dominantBaseline="middle"
                style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 8, fill: '#3a4a60', fontStyle: 'italic' }}>
                — The Gambia —
              </text>
            </svg>
          </div>
          {/* Légende */}
          <div style={{ display: 'flex', gap: 16, padding: '10px 18px', borderTop: '1px solid #2a3650', flexWrap: 'wrap' }}>
            {[
              { color: '#1e5c42', label: 'NEET faible (<25%)' },
              { color: '#5c3d10', label: 'Modéré (25–40%)' },
              { color: '#5c1e1e', label: 'Élevé (>40%)' },
              { color: '#e8a020', label: 'Sélectionné' },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#6b7a99' }}>
                <div style={{ width: 10, height: 10, background: l.color, borderRadius: 3 }} />
                {l.label}
              </div>
            ))}
          </div>
        </div>

        {/* Panel droit */}
        {!selected ? (
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="card-header">
              <div className="card-title"><span className="dot d-orange" />Sélectionnez une région</div>
            </div>
            <div style={{ padding: 20, flex: 1 }}>
              <p style={{ fontSize: 12, color: '#6b7a99', marginBottom: 16, lineHeight: 1.6 }}>
                Cliquez sur la carte ou choisissez une région pour afficher les indicateurs détaillés.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {loading ? Array(14).fill(0).map((_, i) => <Skeleton key={i} h={50} />) :
                  SVG_REGIONS.map(r => {
                    const nv = getNEETForRegion(r.name)
                    const nPct = nv != null ? (nv > 1 ? nv : nv * 100).toFixed(1) : '—'
                    const nColor = nv != null ? (nv > 0.4 ? '#e05c5c' : nv > 0.25 ? '#e8a020' : '#4ecb8d') : '#6b7a99'
                    return (
                      <div key={r.name} onClick={() => handleSelectRegion(r.name)}
                        style={{ background: '#1d2740', border: '1px solid #2a3650', borderRadius: 10, padding: '10px 14px', cursor: 'pointer', transition: 'border-color 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = '#3dbeaa'}
                        onMouseLeave={e => e.currentTarget.style.borderColor = '#2a3650'}
                      >
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#d8e0f0' }}>{r.name}</div>
                        <div style={{ fontSize: 11, color: nColor, marginTop: 3 }}>NEET {nPct}%</div>
                      </div>
                    )
                  })
                }
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Indicateurs région */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-red" />Marché du travail</div>
                <span className="badge badge-warn">{selected}</span>
              </div>
              <div className="card-body">
                {loadingReg ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Skeleton h={20} /> <Skeleton h={20} w="80%" />
                  </div>
                ) : (
                  <>
                    {neet != null && (
                      <>
                        <div className="kpi-label" style={{ marginBottom: 8 }}>Taux NEET</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                          <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 36, color: neet > 0.4 ? '#e05c5c' : neet > 0.25 ? '#e8a020' : '#4ecb8d' }}>
                            {(neet * 100).toFixed(1)}%
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ height: 8, background: '#1d2740', borderRadius: 4, overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${Math.min(neet * 200, 100)}%`, background: neet > 0.4 ? '#e05c5c' : neet > 0.25 ? '#e8a020' : '#4ecb8d', borderRadius: 4, transition: 'width 0.6s' }} />
                            </div>
                            <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 4 }}>
                              {neet > 0.4 ? '⚠ Zone critique — priorité d\'intervention' : neet > 0.25 ? 'Niveau modéré' : 'Niveau satisfaisant'}
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {regionData?.demandes?.par_domaine?.slice(0, 4).map((d, i) => (
                      <div key={i} className="bar-row">
                        <div className="bar-label" title={d.domaine || d.nom}>{(d.domaine || d.nom || '').slice(0, 18)}</div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${Math.round((d.count || d.total || 0) / (regionData.demandes.par_domaine[0]?.count || 1) * 100)}%`, background: '#6b7ff0' }} />
                        </div>
                        <div className="bar-num">{(d.count || d.total || 0).toLocaleString('fr')}</div>
                      </div>
                    ))}
                    {!regionData && !loadingReg && (
                      <div style={{ fontSize: 12, color: '#6b7a99' }}>Cliquez pour charger les données…</div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Offres vs Demandes */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-green" />Adéquation offre / demande</div>
              </div>
              <div className="card-body">
                {loadingReg ? <Skeleton h={80} /> : regionData ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={{ textAlign: 'center', padding: 12, background: '#1d2740', borderRadius: 10 }}>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: '#e8a020' }}>
                        {regionData.demandes?.total?.toLocaleString('fr') || '—'}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 4 }}>Demandes</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 12, background: '#1d2740', borderRadius: 10 }}>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: '#3dbeaa' }}>
                        {regionData.offres?.total?.toLocaleString('fr') || '—'}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 4 }}>Offres</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#6b7a99', textAlign: 'center', padding: 20 }}>
                    Sélectionnez une région pour voir les données
                  </div>
                )}
              </div>
            </div>

            <button className="btn-primary" onClick={() => navigate(`/territoire?region=${encodeURIComponent(selected)}`)}
              style={{ width: '100%', justifyContent: 'center' }}>
              Analyser {selected} en détail →
            </button>
          </div>
        )}
      </div>

      {/* Tableau top régions NEET */}
      {!loading && marche.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="dot d-red" />Classement des régions par taux NEET</div>
            <span style={{ fontSize: 11, color: '#6b7a99' }}>Zones prioritaires d'intervention</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#1d2740' }}>
                  {['Rang', 'Région', 'Taux NEET', 'Niveau de risque', 'Action'].map(h => (
                    <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#6b7a99', fontWeight: 600, borderBottom: '1px solid #2a3650' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...marche]
                  .filter(m => m.taux_neet_moyen != null || m.taux_neet != null)
                  .sort((a, b) => (b.taux_neet_moyen || b.taux_neet || 0) - (a.taux_neet_moyen || a.taux_neet || 0))
                  .slice(0, 8)
                  .map((m, i) => {
                    const n = m.taux_neet_moyen || m.taux_neet || 0
                    const nPct = n > 1 ? n : n * 100
                    const color = nPct > 40 ? '#e05c5c' : nPct > 25 ? '#e8a020' : '#4ecb8d'
                    const label = nPct > 40 ? 'Critique' : nPct > 25 ? 'Modéré' : 'Faible'
                    const regionNom = m.region || m.nom_region || m.nom || '—'
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid #1d2740', transition: 'background 0.15s', cursor: 'pointer' }}
                        onClick={() => handleSelectRegion(regionNom)}
                        onMouseEnter={e => e.currentTarget.style.background = '#1d2740'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '10px 16px', fontFamily: 'DM Mono, monospace', fontSize: 12, color: '#6b7a99' }}>#{i + 1}</td>
                        <td style={{ padding: '10px 16px', fontSize: 13, fontWeight: 600, color: '#d8e0f0' }}>{regionNom}</td>
                        <td style={{ padding: '10px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ flex: 1, maxWidth: 100, height: 6, background: '#1d2740', borderRadius: 4, overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${Math.min(nPct * 2, 100)}%`, background: color, borderRadius: 4 }} />
                            </div>
                            <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, color, fontWeight: 600 }}>{nPct.toFixed(1)}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '10px 16px' }}>
                          <span className="badge" style={{ background: `${color}22`, color }}>{label}</span>
                        </td>
                        <td style={{ padding: '10px 16px' }}>
                          <button onClick={(e) => { e.stopPropagation(); navigate(`/territoire?region=${encodeURIComponent(regionNom)}`) }}
                            className="btn-secondary" style={{ fontSize: 11, padding: '5px 12px' }}>
                            Analyser →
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
