import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import api from '../services/api'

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
          background: '#0f1623', border: '1px solid #2a3650', borderRadius: 8,
          padding: '8px 12px', fontSize: 11, color: '#d8e0f0',
          zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
          maxWidth: 260, whiteSpace: 'normal', lineHeight: 1.5,
        }}>
          {text}
          <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '5px solid #2a3650' }} />
        </div>
      )}
    </div>
  )
}

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6, marginBottom: 6 }} />
}

// ── Carte Leaflet département ─────────────────────────────────────────────────
function DeptMap({ regionNom, selectedDept, onSelectDept, statsData }) {
  const mapRef  = useRef(null)
  const mapObj  = useRef(null)
  const layerRef = useRef(null)

  useEffect(() => {
    if (mapObj.current) return
    const L = window.L
    if (!L) return
    const map = L.map(mapRef.current, {
      center: [14.5, -14.5], zoom: 6, zoomControl: true, attributionControl: false,
    })
    mapObj.current = map
    map.getContainer().style.background = '#0f1623'
  }, [])

  useEffect(() => {
    const L = window.L
    if (!L || !mapObj.current || !regionNom) return

    fetch('/geojson/departements.geojson')
      .then(r => r.json())
      .then(geojson => {
        if (layerRef.current) { layerRef.current.remove(); layerRef.current = null }

        const filtered = {
          ...geojson,
          features: geojson.features.filter(f => {
            const reg = f.properties.region || f.properties.REGION || ''
            return reg.toLowerCase().includes(regionNom.toLowerCase())
          })
        }

        if (!filtered.features.length) return

        const layer = L.geoJSON(filtered, {
          style: (f) => {
            const nom = f.properties.nom || f.properties.NAME || ''
            const isSel = selectedDept === nom
            return {
              fillColor:   isSel ? '#e8a020' : '#1d2740',
              fillOpacity: isSel ? 0.9 : 0.7,
              color:       isSel ? '#fff' : '#3dbeaa',
              weight:      isSel ? 2.5 : 1,
            }
          },
          onEachFeature: (f, lyr) => {
            const nom = f.properties.nom || f.properties.NAME || ''
            lyr.bindTooltip(`
              <div style="font-family:DM Sans,sans-serif;background:#161e2e;border:1px solid #2a3650;border-radius:8px;padding:8px 12px">
                <div style="font-weight:700;color:#fff;font-size:12px">${nom}</div>
                <div style="font-size:10px;color:#6b7a99;margin-top:2px">Cliquez pour analyser</div>
              </div>
            `, { sticky: true, className: 'leaflet-custom-tooltip', opacity: 1 })
            lyr.on('click', () => onSelectDept(nom))
            lyr.on('mouseover', () => { if (selectedDept !== nom) lyr.setStyle({ fillOpacity: 0.9 }) })
            lyr.on('mouseout',  () => { if (selectedDept !== nom) lyr.setStyle({ fillOpacity: 0.7 }) })
          }
        })

        layer.addTo(mapObj.current)
        layerRef.current = layer
        mapObj.current.fitBounds(layer.getBounds(), { padding: [20, 20] })
      })
      .catch(e => console.error('GeoJSON dept:', e))
  }, [regionNom, selectedDept])

  return (
    <>
      <div ref={mapRef} style={{ height: 280, background: '#0f1623', borderRadius: '0 0 12px 12px' }} />
      <style>{`
        .leaflet-custom-tooltip { background: transparent !important; border: none !important; box-shadow: none !important; }
        .leaflet-tooltip-top::before { display: none !important; }
        .leaflet-container { background: #0f1623 !important; }
        .leaflet-control-zoom a { background: #161e2e !important; color: #d8e0f0 !important; border-color: #2a3650 !important; }
      `}</style>
    </>
  )
}

// ── Graphique barres ──────────────────────────────────────────────────────────
function BarChart({ data, keyLabel, keyValue, color = '#6b7ff0' }) {
  if (!data?.length) return <div style={{ fontSize: 12, color: '#6b7a99', fontStyle: 'italic', padding: '8px 0' }}>Aucune donnée</div>
  const max = Math.max(...data.map(d => d[keyValue] || 0)) || 1
  return (
    <div>
      {data.slice(0, 7).map((d, i) => (
        <div key={i} className="bar-row">
          <div className="bar-label" title={d[keyLabel]}>{(d[keyLabel] || '').slice(0, 20)}</div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${Math.round((d[keyValue] || 0) / max * 100)}%`, background: color }} />
          </div>
          <div className="bar-num">{(d[keyValue] || 0).toLocaleString('fr')}</div>
        </div>
      ))}
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function Territoire() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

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

  // Charger régions
  useEffect(() => {
    api.get('/regions/?page_size=100').then(r => setRegions(r.data?.results || r.data || []))
  }, [])

  // Charger stats région
  useEffect(() => {
    if (!selReg) { setStatsReg(null); setDepts([]); return }
    setLoadReg(true); setStatsReg(null); setSelDep(''); setStatsDep(null); setSelCom(null); setStatsCom(null)
    const e = encodeURIComponent(selReg)
    Promise.all([
      api.get(`/stats/demandes/?region=${e}`),
      api.get(`/stats/offres/?region=${e}`),
      api.get(`/stats/marche/?region=${e}`),
      api.get(`/departements/?region__nom=${e}&page_size=100`),
    ]).then(([dem, off, mar, dep]) => {
      setStatsReg({ demandes: dem.data, offres: off.data, marche: mar.data })
      setDepts(dep.data?.results || dep.data || [])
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

  const currentStats   = statsCom || statsDep || statsReg
  const currentLabel   = selCom || selDep || selReg || 'Sénégal'
  const currentLoading = loadCom || loadDep || loadReg

  const neetVal   = currentStats?.marche?.taux_neet_moyen
  const neetPct   = neetVal != null ? (neetVal > 1 ? neetVal : neetVal * 100) : null
  const neetColor = (v) => v == null ? '#6b7a99' : v > 40 ? '#e05c5c' : v > 25 ? '#e8a020' : '#4ecb8d'

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }} className="fade-in">

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn-secondary" onClick={() => navigate('/')} style={{ fontSize: 12 }}>← Accueil</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6b7a99' }}>
          <span style={{ cursor: 'pointer', color: selReg ? '#6b7a99' : '#fff' }} onClick={() => { setSelReg(''); setSelDep(''); setSelCom(null); setSearchParams({}) }}>Sénégal</span>
          {selReg && <><span style={{ color: '#2a3650' }}>/</span><span style={{ cursor: 'pointer', color: selDep ? '#6b7a99' : '#fff', fontWeight: 600 }} onClick={() => { setSelDep(''); setSelCom(null); setSearchParams({ region: selReg }) }}>{selReg}</span></>}
          {selDep && <><span style={{ color: '#2a3650' }}>/</span><span style={{ cursor: 'pointer', color: selCom ? '#6b7a99' : '#fff', fontWeight: 600 }} onClick={() => { setSelCom(null) }}>{selDep}</span></>}
          {selCom && <><span style={{ color: '#2a3650' }}>/</span><span style={{ color: '#fff', fontWeight: 600 }}>{selCom}</span></>}
        </div>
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
                  color: selReg === r.nom ? '#e8a020' : '#d8e0f0',
                  background: selReg === r.nom ? 'rgba(232,160,32,0.08)' : 'transparent',
                  borderLeft: selReg === r.nom ? '3px solid #e8a020' : '3px solid transparent',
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
                      color: selDep === d.nom ? '#3dbeaa' : '#d8e0f0',
                      background: selDep === d.nom ? 'rgba(61,190,170,0.08)' : 'transparent',
                      borderLeft: selDep === d.nom ? '3px solid #3dbeaa' : '3px solid transparent',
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
                <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99' }}>{communes.length}</span>
              </div>
              <div style={{ maxHeight: 220, overflowY: 'auto', padding: '6px 0' }}>
                {communes.map(c => (
                  <div key={c.id_commune || c.id} onClick={() => setSelCom(c.nom)} style={{
                    padding: '6px 14px', fontSize: 11, cursor: 'pointer',
                    color: selCom === c.nom ? '#6b7ff0' : '#a0b0cc',
                    background: selCom === c.nom ? 'rgba(107,127,240,0.08)' : 'transparent',
                    borderLeft: selCom === c.nom ? '3px solid #6b7ff0' : '3px solid transparent',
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
              <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: '#fff', marginBottom: 12 }}>Analyse territoriale</div>
              <p style={{ fontSize: 13, color: '#6b7a99', maxWidth: 380, margin: '0 auto', lineHeight: 1.7 }}>
                Sélectionnez une région dans le menu pour afficher les indicateurs de formation et d'emploi. Naviguez jusqu'au niveau commune pour une analyse fine.
              </p>
            </div>
          ) : (
            <>
              {/* KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                {[
                  { label: 'Demandes', value: currentStats?.demandes?.total, color: '#e8a020', tooltip: 'Total des demandes de formation dans ce territoire' },
                  { label: 'Offres', value: currentStats?.offres?.total, color: '#3dbeaa', tooltip: 'Nombre d\'offres de formation disponibles' },
                  { label: 'Taux NEET', value: neetPct != null ? `${neetPct.toFixed(1)}%` : '—', color: neetColor(neetPct), tooltip: 'Part des jeunes 15-34 ans ni en emploi ni en formation' },
                  { label: 'Taux emploi', value: currentStats?.marche?.taux_emploi_moyen != null ? `${((currentStats.marche.taux_emploi_moyen > 1 ? currentStats.marche.taux_emploi_moyen : currentStats.marche.taux_emploi_moyen * 100)).toFixed(1)}%` : '—', color: '#6b7ff0', tooltip: 'Taux d\'emploi de la population active' },
                ].map((k, i) => (
                  <Tooltip key={i} text={k.tooltip}>
                    <div className="kpi-card" style={{ borderTop: `3px solid ${k.color}`, cursor: 'help', width: '100%' }}>
                      <div className="kpi-label">{k.label} <span style={{ fontSize: 9, color: '#3dbeaa' }}>ⓘ</span></div>
                      {currentLoading ? <Skeleton h={30} w="60%" /> : (
                        <div className="kpi-value" style={{ color: k.color }}>
                          {typeof k.value === 'number' ? k.value.toLocaleString('fr') : k.value ?? '—'}
                        </div>
                      )}
                    </div>
                  </Tooltip>
                ))}
              </div>

              {/* Titre + badge */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, color: '#fff' }}>{currentLabel}</div>
                {neetPct != null && (
                  <span className="badge" style={{ background: `${neetColor(neetPct)}22`, color: neetColor(neetPct), padding: '5px 14px', fontSize: 12 }}>
                    NEET {neetPct.toFixed(1)}% — {neetPct > 40 ? 'Zone critique ⚠' : neetPct > 25 ? 'Modéré' : 'Favorable ✓'}
                  </span>
                )}
              </div>

              {/* Carte département */}
              {selReg && !selDep && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-teal" />Carte des départements — {selReg}</div>
                    <span style={{ fontSize: 11, color: '#6b7a99' }}>Cliquez sur un département</span>
                  </div>
                  <DeptMap regionNom={selReg} selectedDept={selDep} onSelectDept={selectDept} statsData={statsReg} />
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
                        <span style={{ fontSize: 10, color: '#3dbeaa', marginLeft: 4, cursor: 'help' }}>ⓘ</span>
                      </Tooltip>
                    </div>
                    {currentStats?.demandes?.total && (
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99', background: '#1d2740', padding: '2px 8px', borderRadius: 10 }}>
                        {currentStats.demandes.total.toLocaleString('fr')}
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    {currentLoading ? Array(5).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                      <BarChart data={currentStats?.demandes?.par_domaine} keyLabel="domaine" keyValue="count" color="#e8a020" />
                    }
                  </div>
                </div>

                {/* Genre */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot d-purple" />Répartition par genre
                      <Tooltip text="Distribution Hommes/Femmes des demandeurs de formation">
                        <span style={{ fontSize: 10, color: '#3dbeaa', marginLeft: 4, cursor: 'help' }}>ⓘ</span>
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
                              const color = g.genre === 'Femme' ? '#e8a020' : '#6b7ff0'
                              return (
                                <div key={i} style={{ marginBottom: 14 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                    <span style={{ fontSize: 12, color: '#d8e0f0' }}>{g.genre}</span>
                                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, color }}>
                                      {pct}% ({(g.count || 0).toLocaleString('fr')})
                                    </span>
                                  </div>
                                  <div style={{ height: 20, background: '#1d2740', borderRadius: 6, overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 6, transition: 'width 0.6s', display: 'flex', alignItems: 'center', paddingLeft: 8 }}>
                                      {pct > 10 && <span style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{pct}%</span>}
                                    </div>
                                  </div>
                                </div>
                              )
                            })
                          })()}
                        </div>
                      ) : <div style={{ fontSize: 12, color: '#6b7a99', fontStyle: 'italic' }}>Aucune donnée genre</div>
                    }
                  </div>
                </div>

                {/* Offres */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">
                      <span className="dot d-teal" />Offres de formation
                      <Tooltip text="Formations disponibles dans les établissements de ce territoire">
                        <span style={{ fontSize: 10, color: '#3dbeaa', marginLeft: 4, cursor: 'help' }}>ⓘ</span>
                      </Tooltip>
                    </div>
                    {currentStats?.offres?.total != null && (
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99', background: '#1d2740', padding: '2px 8px', borderRadius: 10 }}>
                        {currentStats.offres.total} offres
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    {currentLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} h={14} />) :
                      <BarChart
                        data={currentStats?.offres?.par_filiere || currentStats?.offres?.par_domaine}
                        keyLabel={currentStats?.offres?.par_filiere ? 'filiere' : 'domaine'}
                        keyValue="count" color="#3dbeaa"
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
                        <span style={{ fontSize: 10, color: '#3dbeaa', marginLeft: 4, cursor: 'help' }}>ⓘ</span>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="card-body">
                    {currentLoading ? <Skeleton h={100} /> :
                      currentStats?.marche ? (
                        <div>
                          {[
                            { label: 'Taux NEET', val: neetPct, color: neetColor(neetPct), tooltip: 'Jeunes 15-34 ans hors emploi et formation' },
                            { label: 'Taux d\'emploi', val: currentStats.marche.taux_emploi_moyen != null ? (currentStats.marche.taux_emploi_moyen > 1 ? currentStats.marche.taux_emploi_moyen : currentStats.marche.taux_emploi_moyen * 100) : null, color: '#4ecb8d', tooltip: 'Population active occupant un emploi' },
                          ].map((item, i) => item.val != null && (
                            <div key={i} style={{ marginBottom: 14 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                                <Tooltip text={item.tooltip}>
                                  <span style={{ fontSize: 12, color: '#d8e0f0', cursor: 'help' }}>{item.label} <span style={{ fontSize: 9, color: '#3dbeaa' }}>ⓘ</span></span>
                                </Tooltip>
                                <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: item.color, fontWeight: 700 }}>{item.val.toFixed(1)}%</span>
                              </div>
                              <div style={{ height: 8, background: '#1d2740', borderRadius: 4, overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${Math.min(item.val * 2, 100)}%`, background: item.color, borderRadius: 4, transition: 'width 0.6s' }} />
                              </div>
                            </div>
                          ))}

                          {neetPct != null && neetPct > 40 && (
                            <div className="alert-box">⚠ Zone critique NEET — intervention prioritaire requise</div>
                          )}

                          {currentStats.marche.par_region?.[0]?.commune__departement__region__nom && (
                            <div style={{ marginTop: 10, padding: '8px 12px', background: '#1d2740', borderRadius: 8 }}>
                              <div style={{ fontSize: 10, color: '#6b7a99', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Communes couvertes</div>
                              <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 16, color: '#3dbeaa' }}>
                                {currentStats.marche.par_region[0].nb_communes || '—'}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : <div style={{ fontSize: 12, color: '#6b7a99', fontStyle: 'italic' }}>Aucune donnée marché</div>
                    }
                  </div>
                </div>
              </div>

              {/* Tableau communes */}
              {selDep && communes.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-purple" />Communes — {selDep}</div>
                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99', background: '#1d2740', padding: '2px 8px', borderRadius: 10 }}>{communes.length} communes</span>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#1d2740' }}>
                          {['Commune', 'Statut', 'Action'].map(h => (
                            <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#6b7a99', fontWeight: 600, borderBottom: '1px solid #2a3650' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {communes.slice(0, 25).map((c, i) => (
                          <tr key={i}
                            style={{ borderBottom: '1px solid #1d2740', cursor: 'pointer', background: selCom === c.nom ? 'rgba(107,127,240,0.06)' : 'transparent', transition: 'background 0.15s' }}
                            onClick={() => setSelCom(c.nom)}
                            onMouseEnter={e => { if (selCom !== c.nom) e.currentTarget.style.background = '#1d2740' }}
                            onMouseLeave={e => { e.currentTarget.style.background = selCom === c.nom ? 'rgba(107,127,240,0.06)' : 'transparent' }}
                          >
                            <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: selCom === c.nom ? 600 : 400, color: selCom === c.nom ? '#6b7ff0' : '#d8e0f0' }}>{c.nom}</td>
                            <td style={{ padding: '9px 14px' }}>
                              {selCom === c.nom
                                ? <span className="badge badge-purple">Sélectionnée</span>
                                : <span style={{ fontSize: 11, color: '#6b7a99' }}>—</span>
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
