import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import api from '../services/api'

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6 }} />
}

function BarChart({ data, keyLabel, keyValue, color = '#6b7ff0', max: maxProp }) {
  if (!data?.length) return <div style={{ fontSize: 12, color: '#6b7a99', fontStyle: 'italic' }}>Aucune donnée</div>
  const max = maxProp || Math.max(...data.map(d => d[keyValue] || 0)) || 1
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {data.slice(0, 8).map((d, i) => (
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

export default function Territoire() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const regionParam = searchParams.get('region') || ''
  const deptParam   = searchParams.get('departement') || ''

  const [regions,     setRegions]     = useState([])
  const [departements, setDepts]      = useState([])
  const [communes,    setCommunes]    = useState([])
  const [selectedReg, setSelectedReg] = useState(regionParam)
  const [selectedDep, setSelectedDep] = useState(deptParam)
  const [selectedCom, setSelectedCom] = useState(null)

  const [statsReg,  setStatsReg]  = useState(null)
  const [statsDep,  setStatsDep]  = useState(null)
  const [statsCom,  setStatsCom]  = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [loadingD,  setLoadingD]  = useState(false)
  const [loadingC,  setLoadingC]  = useState(false)

  // Charger régions
  useEffect(() => {
    api.get('/regions/?page_size=100').then(r => setRegions(r.data?.results || r.data || []))
  }, [])

  // Charger stats région
  useEffect(() => {
    if (!selectedReg) { setStatsReg(null); setDepts([]); return }
    setLoading(true); setStatsReg(null); setSelectedDep(''); setStatsDep(null)
    const encoded = encodeURIComponent(selectedReg)
    Promise.all([
      api.get(`/stats/demandes/?region=${encoded}`),
      api.get(`/stats/offres/?region=${encoded}`),
      api.get(`/stats/marche/?region=${encoded}`),
      api.get(`/departements/?region=${encoded}&page_size=100`),
    ]).then(([dem, off, mar, dep]) => {
      setStatsReg({ demandes: dem.data, offres: off.data, marche: mar.data })
      setDepts(dep.data?.results || dep.data || [])
    }).catch(console.error).finally(() => setLoading(false))
  }, [selectedReg])

  // Charger stats département
  useEffect(() => {
    if (!selectedDep) { setStatsDep(null); setCommunes([]); return }
    setLoadingD(true); setStatsDep(null); setSelectedCom(null); setStatsCom(null)
    const encoded = encodeURIComponent(selectedDep)
    Promise.all([
      api.get(`/stats/demandes/?departement=${encoded}`),
      api.get(`/stats/offres/?departement=${encoded}`),
      api.get(`/stats/marche/?departement=${encoded}`),
      api.get(`/communes/?departement=${encoded}&page_size=200`),
    ]).then(([dem, off, mar, com]) => {
      setStatsDep({ demandes: dem.data, offres: off.data, marche: mar.data })
      setCommunes(com.data?.results || com.data || [])
    }).catch(console.error).finally(() => setLoadingD(false))
  }, [selectedDep])

  // Charger stats commune
  useEffect(() => {
    if (!selectedCom) { setStatsCom(null); return }
    setLoadingC(true)
    const encoded = encodeURIComponent(selectedCom)
    Promise.all([
      api.get(`/stats/demandes/?commune=${encoded}`),
      api.get(`/stats/offres/?commune=${encoded}`),
      api.get(`/stats/marche/?commune=${encoded}`),
    ]).then(([dem, off, mar]) => {
      setStatsCom({ demandes: dem.data, offres: off.data, marche: mar.data })
    }).catch(console.error).finally(() => setLoadingC(false))
  }, [selectedCom])

  const selectRegion = (nom) => {
    setSelectedReg(nom); setSelectedDep(''); setSelectedCom(null)
    setSearchParams({ region: nom })
  }
  const selectDept = (nom) => {
    setSelectedDep(nom); setSelectedCom(null)
    setSearchParams({ region: selectedReg, departement: nom })
  }

  const currentStats = statsCom || statsDep || statsReg
  const currentLabel = selectedCom || selectedDep || selectedReg || 'Sénégal'
  const currentLoading = loadingC || loadingD || loading

  const neetVal = currentStats?.marche?.taux_neet_moyen || currentStats?.marche?.taux_neet
  const neetPct = neetVal != null ? (neetVal > 1 ? neetVal : neetVal * 100) : null
  const neetColor = neetPct != null ? (neetPct > 40 ? '#e05c5c' : neetPct > 25 ? '#e8a020' : '#4ecb8d') : '#6b7a99'

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn-secondary" onClick={() => navigate('/')} style={{ fontSize: 12 }}>← Accueil</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6b7a99' }}>
          <span style={{ cursor: 'pointer', color: selectedReg ? '#6b7a99' : '#fff' }} onClick={() => { setSelectedReg(''); setSelectedDep(''); setSelectedCom(null) }}>Sénégal</span>
          {selectedReg && <><span style={{ color: '#2a3650' }}>/</span><span style={{ cursor: 'pointer', color: selectedDep ? '#6b7a99' : '#fff', fontWeight: 600 }} onClick={() => { setSelectedDep(''); setSelectedCom(null) }}>{selectedReg}</span></>}
          {selectedDep && <><span style={{ color: '#2a3650' }}>/</span><span style={{ cursor: 'pointer', color: selectedCom ? '#6b7a99' : '#fff', fontWeight: 600 }} onClick={() => setSelectedCom(null)}>{selectedDep}</span></>}
          {selectedCom && <><span style={{ color: '#2a3650' }}>/</span><span style={{ color: '#fff', fontWeight: 600 }}>{selectedCom}</span></>}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 18 }}>

        {/* Sidebar navigation territoire */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Régions */}
          <div className="card">
            <div className="card-header">
              <div className="card-title"><span className="dot d-orange" />Régions</div>
            </div>
            <div style={{ maxHeight: 240, overflowY: 'auto', padding: '6px 0' }}>
              {regions.map(r => (
                <div key={r.id} onClick={() => selectRegion(r.nom)}
                  style={{
                    padding: '8px 14px', fontSize: 12, cursor: 'pointer', fontWeight: selectedReg === r.nom ? 600 : 400,
                    color: selectedReg === r.nom ? '#e8a020' : '#d8e0f0',
                    background: selectedReg === r.nom ? 'rgba(232,160,32,0.08)' : 'transparent',
                    borderLeft: selectedReg === r.nom ? '3px solid #e8a020' : '3px solid transparent',
                    transition: 'all 0.15s',
                  }}
                >
                  {r.nom}
                </div>
              ))}
            </div>
          </div>

          {/* Départements */}
          {selectedReg && (
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-teal" />Départements</div>
              </div>
              <div style={{ maxHeight: 200, overflowY: 'auto', padding: '6px 0' }}>
                {loading ? Array(4).fill(0).map((_, i) => <div key={i} style={{ padding: '6px 14px' }}><Skeleton h={14} /></div>) :
                  departements.map(d => (
                    <div key={d.id} onClick={() => selectDept(d.nom)}
                      style={{
                        padding: '7px 14px', fontSize: 12, cursor: 'pointer', fontWeight: selectedDep === d.nom ? 600 : 400,
                        color: selectedDep === d.nom ? '#3dbeaa' : '#d8e0f0',
                        background: selectedDep === d.nom ? 'rgba(61,190,170,0.08)' : 'transparent',
                        borderLeft: selectedDep === d.nom ? '3px solid #3dbeaa' : '3px solid transparent',
                        transition: 'all 0.15s',
                      }}
                    >
                      {d.nom}
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {/* Communes */}
          {selectedDep && (
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="dot d-purple" />Communes</div>
                <span style={{ fontSize: 10, color: '#6b7a99', fontFamily: 'DM Mono, monospace' }}>{communes.length}</span>
              </div>
              <div style={{ maxHeight: 220, overflowY: 'auto', padding: '6px 0' }}>
                {loadingD ? Array(6).fill(0).map((_, i) => <div key={i} style={{ padding: '6px 14px' }}><Skeleton h={12} /></div>) :
                  communes.map(c => (
                    <div key={c.id_commune || c.id} onClick={() => setSelectedCom(c.nom)}
                      style={{
                        padding: '6px 14px', fontSize: 11, cursor: 'pointer',
                        color: selectedCom === c.nom ? '#6b7ff0' : '#a0b0cc',
                        background: selectedCom === c.nom ? 'rgba(107,127,240,0.08)' : 'transparent',
                        borderLeft: selectedCom === c.nom ? '3px solid #6b7ff0' : '3px solid transparent',
                        transition: 'all 0.15s',
                      }}
                    >
                      {c.nom}
                    </div>
                  ))
                }
              </div>
            </div>
          )}
        </div>

        {/* Contenu principal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {!selectedReg ? (
            <div className="card" style={{ padding: 40, textAlign: 'center' }}>
              <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, color: '#fff', marginBottom: 12 }}>
                Analyse territoriale
              </div>
              <p style={{ fontSize: 13, color: '#6b7a99', maxWidth: 400, margin: '0 auto', lineHeight: 1.7 }}>
                Sélectionnez une région dans le menu de gauche pour afficher les indicateurs détaillés de formation et d'emploi.
              </p>
            </div>
          ) : (
            <>
              {/* KPIs territoire */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                {[
                  { label: 'Demandes', value: currentStats?.demandes?.total, color: '#e8a020' },
                  { label: 'Offres', value: currentStats?.offres?.total, color: '#3dbeaa' },
                  { label: 'Taux NEET', value: neetPct != null ? `${neetPct.toFixed(1)}%` : '—', color: neetColor },
                  { label: 'Taux emploi', value: currentStats?.marche?.taux_emploi_moyen != null
                      ? `${((currentStats.marche.taux_emploi_moyen > 1 ? currentStats.marche.taux_emploi_moyen : currentStats.marche.taux_emploi_moyen * 100)).toFixed(1)}%`
                      : '—', color: '#6b7ff0' },
                ].map((k, i) => (
                  <div key={i} className="kpi-card" style={{ borderTop: `3px solid ${k.color}` }}>
                    <div className="kpi-label">{k.label}</div>
                    {currentLoading
                      ? <Skeleton h={32} w="60%" />
                      : <div className="kpi-value" style={{ color: k.color }}>{k.value?.toLocaleString?.('fr') ?? k.value ?? '—'}</div>
                    }
                  </div>
                ))}
              </div>

              {/* Titre territoire */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, color: '#fff' }}>
                  {currentLabel}
                </div>
                {neetPct != null && (
                  <span className="badge" style={{ background: `${neetColor}22`, color: neetColor, padding: '4px 14px', fontSize: 12 }}>
                    NEET {neetPct.toFixed(1)}% — {neetPct > 40 ? 'Zone critique' : neetPct > 25 ? 'Modéré' : 'Favorable'}
                  </span>
                )}
              </div>

              {/* Graphiques */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

                {/* Demandes par domaine */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-orange" />Demandes par domaine</div>
                    {currentStats?.demandes?.total && (
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99', background: '#1d2740', padding: '2px 8px', borderRadius: 10 }}>
                        {currentStats.demandes.total.toLocaleString('fr')}
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    {currentLoading ? Array(5).fill(0).map((_, i) => <Skeleton key={i} h={14} w={`${70 + i * 5}%`} style={{ marginBottom: 10 }} />) :
                      <BarChart data={currentStats?.demandes?.par_domaine} keyLabel="domaine" keyValue="count" color="#e8a020" />
                    }
                  </div>
                </div>

                {/* Demandes par genre */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-purple" />Répartition par genre</div>
                  </div>
                  <div className="card-body">
                    {currentLoading ? <Skeleton h={80} /> :
                      currentStats?.demandes?.par_genre ? (
                        <div>
                          {(() => {
                            const genres = currentStats.demandes.par_genre
                            const total  = genres.reduce((s, g) => s + (g.count || 0), 0) || 1
                            return genres.map((g, i) => {
                              const pct = Math.round((g.count || 0) / total * 100)
                              const color = g.genre === 'Femme' ? '#e8a020' : '#6b7ff0'
                              return (
                                <div key={i} style={{ marginBottom: 14 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                    <span style={{ fontSize: 12, color: '#d8e0f0' }}>{g.genre || g.label || '—'}</span>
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

                {/* Offres disponibles */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-teal" />Offres par filière</div>
                    {currentStats?.offres?.total && (
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99', background: '#1d2740', padding: '2px 8px', borderRadius: 10 }}>
                        {currentStats.offres.total} offres
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    {currentLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} h={14} style={{ marginBottom: 10 }} />) :
                      <BarChart data={currentStats?.offres?.par_filiere || currentStats?.offres?.par_domaine} keyLabel="filiere" keyValue="count" color="#3dbeaa" />
                    }
                  </div>
                </div>

                {/* Marché travail + potentialité */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-red" />Marché du travail</div>
                  </div>
                  <div className="card-body">
                    {currentLoading ? <Skeleton h={100} /> :
                      currentStats?.marche ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {[
                            { label: 'Taux NEET', val: neetPct, color: neetColor },
                            { label: 'Taux d\'emploi', val: currentStats.marche.taux_emploi_moyen != null ? (currentStats.marche.taux_emploi_moyen > 1 ? currentStats.marche.taux_emploi_moyen : currentStats.marche.taux_emploi_moyen * 100) : null, color: '#4ecb8d' },
                          ].map((item, i) => item.val != null && (
                            <div key={i}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                <span style={{ fontSize: 12, color: '#d8e0f0' }}>{item.label}</span>
                                <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, color: item.color, fontWeight: 600 }}>{item.val.toFixed(1)}%</span>
                              </div>
                              <div style={{ height: 7, background: '#1d2740', borderRadius: 4, overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${Math.min(item.val * 2, 100)}%`, background: item.color, borderRadius: 4, transition: 'width 0.6s' }} />
                              </div>
                            </div>
                          ))}

                          {currentStats.marche.communes_critiques > 0 && (
                            <div className="alert-box">
                              <span>⚠</span>
                              {currentStats.marche.communes_critiques} commune{currentStats.marche.communes_critiques > 1 ? 's' : ''} en zone critique NEET
                            </div>
                          )}

                          {currentStats.marche.potentialites?.length > 0 && (
                            <div style={{ background: '#1d2740', borderRadius: 10, padding: '10px 14px', marginTop: 6 }}>
                              <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#6b7a99', marginBottom: 8 }}>Potentialités</div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                {currentStats.marche.potentialites.slice(0, 5).map((p, i) => (
                                  <span key={i} className="badge badge-teal" style={{ fontSize: 10 }}>{p}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : <div style={{ fontSize: 12, color: '#6b7a99', fontStyle: 'italic' }}>Aucune donnée marché</div>
                    }
                  </div>
                </div>
              </div>

              {/* Tableau communes si département sélectionné */}
              {selectedDep && communes.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title"><span className="dot d-purple" />Communes du département {selectedDep}</div>
                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#6b7a99', background: '#1d2740', padding: '2px 8px', borderRadius: 10 }}>{communes.length} communes</span>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#1d2740' }}>
                          {['Commune', 'Taux NEET', 'Taux emploi', 'Offres', 'Action'].map(h => (
                            <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#6b7a99', fontWeight: 600, borderBottom: '1px solid #2a3650' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {communes.slice(0, 20).map((c, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid #1d2740', cursor: 'pointer', transition: 'background 0.15s' }}
                            onClick={() => setSelectedCom(c.nom)}
                            onMouseEnter={e => e.currentTarget.style.background = '#1d2740'}
                            onMouseLeave={e => e.currentTarget.style.background = selectedCom === c.nom ? 'rgba(107,127,240,0.06)' : 'transparent'}
                          >
                            <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: selectedCom === c.nom ? 600 : 400, color: selectedCom === c.nom ? '#6b7ff0' : '#d8e0f0' }}>
                              {c.nom}
                            </td>
                            <td style={{ padding: '9px 14px', fontSize: 12, color: '#6b7a99', fontFamily: 'DM Mono, monospace' }}>—</td>
                            <td style={{ padding: '9px 14px', fontSize: 12, color: '#6b7a99', fontFamily: 'DM Mono, monospace' }}>—</td>
                            <td style={{ padding: '9px 14px', fontSize: 12, color: '#6b7a99', fontFamily: 'DM Mono, monospace' }}>—</td>
                            <td style={{ padding: '9px 14px' }}>
                              <button onClick={(e) => { e.stopPropagation(); setSelectedCom(c.nom) }}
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
