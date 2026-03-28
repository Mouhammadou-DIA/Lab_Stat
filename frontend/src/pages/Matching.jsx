import { useState, useEffect } from 'react'
import { TrendingDown, ArrowDownUp, Check, Crosshair } from 'lucide-react'
import api from '../services/api'

const M = {
  muted: '#64748b',
  text: '#334155',
  heading: '#0f172a',
  border: '#e2e8f0',
  slab: '#f8fafc',
  track: '#e2e8f0',
  primary: '#1e3a8a',
  cyan: '#0891b2',
}

function Skeleton({ w = '100%', h = 20 }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: 6 }} />
}

export default function Matching() {
  const [data,       setData]      = useState(null)
  const [regions,    setRegions]   = useState([])
  const [region,     setRegion]    = useState('')
  const [loading,    setLoading]   = useState(true)
  const [filter,     setFilter]    = useState('all')
  const [besoins,    setBesoins]   = useState([])
  const [loadBes,    setLoadBes]   = useState(false)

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
    const params = region ? `?region=${encodeURIComponent(region)}&page_size=50` : '?page_size=50'
    api.get(`/recrutement/${params}`)
      .then(r => setBesoins(r.data?.results || r.data || []))
      .catch(() => setBesoins([]))
      .finally(() => setLoadBes(false))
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
    gap:      { label: 'Déficit',    color: '#e11d48', bg: 'rgba(225,29,72,0.08)',   Icon: TrendingDown, badge: 'badge-alert', desc: 'Demande > Offre' },
    tension:  { label: 'Tension',    color: '#0284c7', bg: 'rgba(2,132,199,0.1)',    Icon: ArrowDownUp,  badge: 'badge-warn',  desc: 'Déséquilibre' },
    adequate: { label: 'Adéquat',    color: '#059669', bg: 'rgba(5,150,105,0.1)',    Icon: Check,         badge: 'badge-ok',   desc: 'Équilibré' },
  }

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* En-tête */}
      <div style={{ background: 'linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)', border: `1px solid ${M.border}`, borderRadius: 12, padding: '16px 22px', boxShadow: '0 1px 3px rgba(15,23,42,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 22, color: M.heading }}>Matching Formation — Emploi</div>
            <div style={{ fontSize: 12, color: M.muted, marginTop: 3 }}>Analyse de l'adéquation entre l'offre de formation et la demande par filière</div>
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
          { label: 'Score adéquation global', value: data?.score_adequation != null ? `${data.score_adequation}%` : '—', color: M.primary, sub: 'filières demandes couvertes' },
          { label: 'Filières en déficit', value: gaps.length, color: '#e11d48', sub: 'demande > offre disponible' },
          { label: 'Filières en tension', value: tensions.length, color: '#0284c7', sub: 'déséquilibre notable' },
          { label: 'Filières adéquates', value: adequate.length, color: '#059669', sub: 'offre satisfait la demande' },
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
        <span style={{ fontSize: 12, color: M.muted }}>Afficher :</span>
        {[
          { val: 'all',      label: 'Tout' },
          { val: 'gap',      label: 'Déficits' },
          { val: 'tension',  label: 'Tensions' },
          { val: 'adequate', label: 'Adéquats' },
        ].map(f => (
          <button key={f.val} onClick={() => setFilter(f.val)}
            style={{
              padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid',
              borderColor: filter === f.val ? M.primary : M.border,
              background: filter === f.val ? 'rgba(30, 58, 138, 0.1)' : M.slab,
              color: filter === f.val ? M.primary : M.muted,
              transition: 'all 0.2s',
            }}
          >
            {f.label}
          </button>
        ))}
        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 11, color: M.muted, marginLeft: 'auto' }}>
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
          <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: M.muted }}>
            Aucune donnée disponible. L'endpoint /api/stats/matching/ doit être configuré.
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '8px 18px', background: M.slab, borderBottom: `1px solid ${M.border}` }}>
              {['Filière / Domaine', 'Demande', 'Offre', 'Ratio', 'Statut'].map(h => (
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
                    {item.demande?.toLocaleString('fr') ?? '—'}
                  </div>
                  <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: M.cyan, fontWeight: 600 }}>
                    {item.offre?.toLocaleString('fr') ?? '—'}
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

      {/* Besoins en recrutement */}
      {(loadBes || besoins.length > 0) && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="dot d-purple" />Besoins en recrutement déclarés</div>
            <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: M.muted, background: M.slab, border: `1px solid ${M.border}`, padding: '2px 8px', borderRadius: 10 }}>
              {besoins.length} besoin{besoins.length > 1 ? 's' : ''}
            </span>
          </div>
          {loadBes ? (
            <div style={{ padding: 16 }}>{Array(4).fill(0).map((_, i) => <Skeleton key={i} h={36} style={{ marginBottom: 6 }} />)}</div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '8px 18px', background: M.slab, borderBottom: `1px solid ${M.border}` }}>
                {['Poste / Filière', 'Entreprise', 'Postes', 'Contrat', 'Priorité'].map(h => (
                  <div key={h} style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: M.muted, fontWeight: 600 }}>{h}</div>
                ))}
              </div>
              {besoins.slice(0, 20).map((b, i) => {
                const prioriteColor = b.priorite === 'HAUTE' ? '#e11d48' : b.priorite === 'MOYENNE' ? '#0284c7' : '#059669'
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
      )}

      {/* Recommandations */}
      {!loading && gaps.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="dot d-red" />Recommandations prioritaires</div>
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
                    Déficit de <span style={{ color: '#e11d48', fontWeight: 600 }}>{((g.demande || 0) - (g.offre || 0)).toLocaleString('fr')}</span> places.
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
