import { useState, useEffect } from 'react'
import api from '../services/api'

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6 }} />
}

export default function Matching() {
  const [data,      setData]      = useState(null)
  const [regions,   setRegions]   = useState([])
  const [region,    setRegion]    = useState('')
  const [loading,   setLoading]   = useState(true)
  const [filter,    setFilter]    = useState('all')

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

  const gaps     = data?.gaps || []
  const tensions = data?.tensions || []
  const adequate = data?.adequate || []

  const allItems = [
    ...gaps.map(g     => ({ ...g, type: 'gap'     })),
    ...tensions.map(t => ({ ...t, type: 'tension' })),
    ...adequate.map(a => ({ ...a, type: 'adequate'})),
  ]

  const filtered = filter === 'all' ? allItems : allItems.filter(i => i.type === filter)

  const typeConfig = {
    gap:      { label: 'Déficit',    color: '#e05c5c', bg: 'rgba(224,92,92,0.1)',    icon: '↓', badge: 'badge-alert', desc: 'Demande > Offre' },
    tension:  { label: 'Tension',    color: '#e8a020', bg: 'rgba(232,160,32,0.1)',   icon: '↕', badge: 'badge-warn',  desc: 'Déséquilibre' },
    adequate: { label: 'Adéquat',    color: '#4ecb8d', bg: 'rgba(78,203,141,0.1)',   icon: '✓', badge: 'badge-ok',   desc: 'Équilibré' },
  }

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* En-tête */}
      <div style={{ background: 'linear-gradient(135deg,#1d2740 0%,#0f1a2e 100%)', border: '1px solid #2a3650', borderRadius: 12, padding: '16px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: '#fff' }}>Matching Formation — Emploi</div>
            <div style={{ fontSize: 12, color: '#6b7a99', marginTop: 3 }}>Analyse de l'adéquation entre l'offre de formation et la demande par filière</div>
          </div>
          <select className="custom-select" value={region} onChange={e => setRegion(e.target.value)} style={{ fontSize: 13, padding: '8px 32px 8px 14px' }}>
            <option value="">Tout le Sénégal</option>
            {regions.map(r => <option key={r.id} value={r.nom}>{r.nom}</option>)}
          </select>
        </div>
      </div>

      {/* Résumé KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        {[
          { label: 'Score adéquation global', value: data?.score_adequation != null ? `${data.score_adequation}%` : '—', color: '#e8a020', sub: 'filières demandes couvertes' },
          { label: 'Filières en déficit', value: gaps.length, color: '#e05c5c', sub: 'demande > offre disponible' },
          { label: 'Filières en tension', value: tensions.length, color: '#e8a020', sub: 'déséquilibre notable' },
          { label: 'Filières adéquates', value: adequate.length, color: '#4ecb8d', sub: 'offre satisfait la demande' },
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
            <div className="card-title"><span className="dot d-green" />Score d'adéquation global</div>
            <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: data.score_adequation >= 70 ? '#4ecb8d' : data.score_adequation >= 40 ? '#e8a020' : '#e05c5c', fontWeight: 700 }}>
              {data.score_adequation}%
            </span>
          </div>
          <div className="card-body">
            <div style={{ height: 14, background: '#1d2740', borderRadius: 8, overflow: 'hidden', marginBottom: 12 }}>
              <div style={{
                height: '100%',
                width: `${data.score_adequation}%`,
                background: `linear-gradient(90deg, #e05c5c ${100 - data.score_adequation}%, #e8a020 60%, #4ecb8d)`,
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
                  <div style={{ fontSize: 10, color: '#6b7a99', marginTop: 2 }}>{cfg.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filtres */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: '#6b7a99' }}>Afficher :</span>
        {[
          { val: 'all',      label: 'Tout' },
          { val: 'gap',      label: 'Déficits' },
          { val: 'tension',  label: 'Tensions' },
          { val: 'adequate', label: 'Adéquats' },
        ].map(f => (
          <button key={f.val} onClick={() => setFilter(f.val)}
            style={{
              padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid',
              borderColor: filter === f.val ? '#e8a020' : '#2a3650',
              background: filter === f.val ? 'rgba(232,160,32,0.12)' : '#1d2740',
              color: filter === f.val ? '#e8a020' : '#6b7a99',
              transition: 'all 0.2s',
            }}
          >
            {f.label}
          </button>
        ))}
        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 11, color: '#6b7a99', marginLeft: 'auto' }}>
          {filtered.length} filière{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      {/* Table matching */}
      <div className="card">
        <div className="card-header">
          <div className="card-title"><span className="dot d-teal" />Analyse par filière</div>
        </div>
        {loading ? (
          <div style={{ padding: 20 }}>{Array(6).fill(0).map((_, i) => <Skeleton key={i} h={42} style={{ marginBottom: 8 }} />)}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: '#6b7a99' }}>
            Aucune donnée disponible. L'endpoint /api/stats/matching/ doit être configuré.
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '8px 18px', background: '#1d2740', borderBottom: '1px solid #2a3650' }}>
              {['Filière / Domaine', 'Demande', 'Offre', 'Ratio', 'Statut'].map(h => (
                <div key={h} style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#6b7a99', fontWeight: 600 }}>{h}</div>
              ))}
            </div>
            {filtered.map((item, i) => {
              const cfg   = typeConfig[item.type]
              const ratio = item.offre && item.demande ? (item.offre / item.demande * 100).toFixed(0) : null
              return (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '12px 18px', borderBottom: '1px solid #1d2740', transition: 'background 0.15s', alignItems: 'center' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#1d2740'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#d8e0f0' }}>{item.filiere || item.domaine || '—'}</div>
                    {item.domaine && item.filiere && <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 2 }}>{item.domaine}</div>}
                  </div>
                  <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: '#e8a020', fontWeight: 600 }}>
                    {item.demande?.toLocaleString('fr') ?? '—'}
                  </div>
                  <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: '#3dbeaa', fontWeight: 600 }}>
                    {item.offre?.toLocaleString('fr') ?? '—'}
                  </div>
                  <div>
                    {ratio != null && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 6, background: '#0f1623', borderRadius: 4, overflow: 'hidden', maxWidth: 60 }}>
                          <div style={{ height: '100%', width: `${Math.min(parseInt(ratio), 100)}%`, background: cfg.color, borderRadius: 4 }} />
                        </div>
                        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 11, color: cfg.color }}>{ratio}%</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14 }}>{cfg.icon}</span>
                    <div>
                      <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
                      <div style={{ fontSize: 10, color: '#6b7a99', marginTop: 2 }}>{cfg.desc}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>

      {/* Recommandations */}
      {!loading && gaps.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="dot d-red" />Recommandations prioritaires</div>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {gaps.slice(0, 4).map((g, i) => (
                <div key={i} style={{ background: 'rgba(224,92,92,0.06)', border: '1px solid rgba(224,92,92,0.2)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>🎯</span>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#d8e0f0' }}>{g.filiere || g.domaine}</div>
                  </div>
                  <div style={{ fontSize: 11, color: '#6b7a99', lineHeight: 1.5 }}>
                    Déficit de <span style={{ color: '#e05c5c', fontWeight: 600 }}>{((g.demande || 0) - (g.offre || 0)).toLocaleString('fr')}</span> places.
                    Ouvrir de nouvelles offres dans cette filière.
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
