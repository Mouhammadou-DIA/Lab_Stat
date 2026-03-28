import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, MapPinned, BarChart2, Target, AlertCircle, ArrowRight } from 'lucide-react'

const features = [
  { Icon: MapPinned, label: 'Analyse territoriale', desc: 'Vue nationale, régionale et départementale en temps réel' },
  { Icon: BarChart2, label: 'Adéquation formation-emploi', desc: 'Identifier les gaps et tensions par filière et territoire' },
  { Icon: Target,    label: 'Indicateurs NEET', desc: 'Cibler et prioriser les zones d\'intervention' },
]

const STATS = [
  { value: '100 478', label: 'Demandes' },
  { value: '14',      label: 'Régions' },
  { value: '46',      label: 'Départements' },
  { value: '558',     label: 'Communes' },
]

export default function Login() {
  const { t, i18n } = useTranslation()
  const { login, loading } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)
  const [error,    setError]    = useState(null)

  const from = location.state?.from?.pathname || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch {
      setError('Identifiants incorrects. Vérifiez votre email et mot de passe.')
    }
  }

  const setLang = (lang) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('lang', lang)
  }
  const isFr = i18n.language.startsWith('fr')

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      {/* ══ PANNEAU GAUCHE — Marine ══════════════════════════════════════ */}
      <div className="hidden lg:flex" style={{
        width: '46%', flexShrink: 0,
        background: 'linear-gradient(160deg, #0C1D3A 0%, #0F2649 55%, #0C1D3A 100%)',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '44px 48px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Motif géométrique décoratif */}
        <div style={{
          position: 'absolute', top: 0, right: 0,
          width: 380, height: 380,
          background: 'radial-gradient(circle at center, rgba(249,115,22,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: -40, left: -40,
          width: 320, height: 320,
          background: 'radial-gradient(circle at center, rgba(84,72,200,0.1) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        {/* Grille de points subtile */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }} />

        {/* Logo */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden',
            }}>
              <img src="/logo.png" alt="3FPT" style={{ width: 34, height: 34, objectFit: 'contain' }} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.01em' }}>3FPT</div>
              <div style={{ fontSize: 10, color: '#FCA171', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Sénégal
              </div>
            </div>
          </div>
        </div>

        {/* Contenu central */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-block',
            background: 'rgba(192,74,18,0.2)',
            border: '1px solid rgba(249,115,22,0.3)',
            borderRadius: 999,
            padding: '5px 14px',
            fontSize: 11, fontWeight: 700,
            color: '#FCA171',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            marginBottom: 20,
          }}>
            Plateforme Décisionnelle
          </div>

          <div style={{
            fontFamily: 'DM Serif Display, serif',
            fontSize: 40,
            color: '#FFFFFF',
            lineHeight: 1.12,
            marginBottom: 20,
            letterSpacing: '-0.02em',
          }}>
            Données pour<br />
            <span style={{ color: '#FCA171' }}>mieux décider</span>
          </div>

          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 1.75, maxWidth: 360, marginBottom: 36 }}>
            La plateforme de référence pour l'analyse de l'emploi et de la formation professionnelle au Sénégal.
          </p>

          {/* Features */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 44 }}>
            {features.map(({ Icon, label, desc }, i) => (
              <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: 'rgba(249,115,22,0.15)',
                  border: '1px solid rgba(249,115,22,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={17} style={{ color: '#FCA171' }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.92)', marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.48)', lineHeight: 1.5 }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Stats mini-grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            {STATS.map(({ value, label }, i) => (
              <div key={i} style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                padding: '10px 8px',
                textAlign: 'center',
              }}>
                <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#FFFFFF', lineHeight: 1 }}>{value}</div>
                <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        <p style={{ position: 'relative', zIndex: 1, fontSize: 10, color: 'rgba(255,255,255,0.28)', fontWeight: 500 }}>
          © {new Date().getFullYear()} 3FPT — Usage interne strictement réservé
        </p>
      </div>

      {/* ══ PANNEAU DROIT — Formulaire ═══════════════════════════════════ */}
      <div style={{
        flex: 1,
        background: '#EDE8E0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 32px',
        position: 'relative',
      }}>
        {/* Sélecteur de langue FR / EN */}
        <div style={{ position: 'absolute', top: 24, right: 28 }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            background: '#FFFFFF',
            border: '1.5px solid #DDD5C8',
            borderRadius: 8, overflow: 'hidden', height: 32,
          }}>
            {[{ code: 'fr', label: 'FR' }, { code: 'en', label: 'EN' }].map(({ code, label }, i) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                style={{
                  border: 'none',
                  borderRight: i === 0 ? '1px solid #DDD5C8' : 'none',
                  cursor: 'pointer',
                  padding: '0 12px',
                  height: '100%',
                  fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                  background: (code === 'fr' ? isFr : !isFr) ? '#0C1D3A' : 'transparent',
                  color:      (code === 'fr' ? isFr : !isFr) ? '#FFFFFF' : '#8A7668',
                  transition: 'all 0.15s',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Logo mobile uniquement */}
        <div className="lg:hidden" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.png" alt="3FPT" style={{ height: 40, width: 'auto' }} />
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0C1D3A' }}>3FPT</div>
          </div>
        </div>

        {/* Formulaire */}
        <div style={{ width: '100%', maxWidth: 400 }}>

          {/* En-tête */}
          <div style={{ marginBottom: 32 }}>
            <div style={{
              fontFamily: 'DM Serif Display, serif',
              fontSize: 30,
              color: '#180E05',
              lineHeight: 1.15,
              marginBottom: 8,
            }}>
              Connexion
            </div>
            <p style={{ fontSize: 13.5, color: '#8A7668', lineHeight: 1.6 }}>
              Accès réservé aux agents et analystes autorisés.
            </p>
          </div>

          {/* Carte formulaire */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #DDD5C8',
            borderRadius: 16,
            padding: '28px 28px 24px',
            boxShadow: '0 4px 32px rgba(24,14,5,0.09)',
          }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* Email */}
              <div>
                <label style={{
                  display: 'block', fontSize: 11.5, fontWeight: 700,
                  color: '#3A2E24', marginBottom: 7,
                  textTransform: 'uppercase', letterSpacing: '0.07em',
                }}>
                  Adresse email
                </label>
                <input
                  type="email"
                  className="input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="prenom.nom@3fpt.sn"
                  required
                  autoFocus
                />
              </div>

              {/* Mot de passe */}
              <div>
                <label style={{
                  display: 'block', fontSize: 11.5, fontWeight: 700,
                  color: '#3A2E24', marginBottom: 7,
                  textTransform: 'uppercase', letterSpacing: '0.07em',
                }}>
                  Mot de passe
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    className="input"
                    style={{ paddingRight: 42 }}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    style={{
                      position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', color: '#8A7668', cursor: 'pointer', padding: 0,
                    }}
                  >
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Erreur */}
              {error && (
                <div style={{
                  background: 'rgba(212,43,72,0.07)',
                  border: '1px solid rgba(212,43,72,0.25)',
                  borderLeft: '3px solid #D42B48',
                  borderRadius: 8,
                  padding: '10px 14px',
                  fontSize: 13, color: '#9F1239',
                  display: 'flex', gap: 8, alignItems: 'center',
                }}>
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  {error}
                </div>
              )}

              {/* Bouton */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  padding: '13px',
                  background: loading ? '#8A7668' : '#0C1D3A',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 10,
                  fontSize: 14, fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                  transition: 'background 0.2s, transform 0.15s, box-shadow 0.2s',
                  boxShadow: loading ? 'none' : '0 4px 16px rgba(12,29,58,0.3)',
                  marginTop: 4,
                  letterSpacing: '0.01em',
                }}
                onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = '#152B52'; e.currentTarget.style.transform = 'translateY(-1px)' }}}
                onMouseLeave={e => { if (!loading) { e.currentTarget.style.background = '#0C1D3A'; e.currentTarget.style.transform = 'translateY(0)' }}}
              >
                {loading ? (
                  <>
                    <svg style={{ animation: 'spin 1s linear infinite', width: 16, height: 16 }} fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Connexion en cours…
                  </>
                ) : (
                  <>
                    Se connecter
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Avertissement sécurité */}
          <div style={{
            marginTop: 20,
            padding: '12px 16px',
            background: 'rgba(12,29,58,0.06)',
            border: '1px solid rgba(12,29,58,0.12)',
            borderRadius: 10,
            fontSize: 11,
            color: '#8A7668',
            lineHeight: 1.6,
          }}>
            🔒 Cette plateforme contient des données sensibles sur l'emploi et la formation. Tout accès non autorisé est interdit et tracé.
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
