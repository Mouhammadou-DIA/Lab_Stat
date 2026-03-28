import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Globe, MapPinned, BarChart2, Target, AlertCircle, Lock } from 'lucide-react'

const PANEL = {
  bg: '#ffffff',
  border: '#e2e8f0',
  muted: '#64748b',
  text: '#334155',
  heading: '#0f172a',
  slab: '#f8fafc',
}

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
      setError(t('auth.login_error') || 'Identifiants incorrects. Vérifiez votre email et mot de passe.')
    }
  }

  const toggleLang = () => {
    const next = i18n.language.startsWith('fr') ? 'en' : 'fr'
    i18n.changeLanguage(next)
    localStorage.setItem('lang', next)
  }

  const features = [
    { Icon: MapPinned, label: 'Analyse territoriale', desc: 'Vue nationale, régionale et départementale' },
    { Icon: BarChart2, label: 'Adéquation formation-emploi', desc: 'Identifier les gaps et tensions par territoire' }, // No change here, just context
    { Icon: Target, label: 'Indicateurs NEET', desc: 'Cibler les zones prioritaires d\'intervention' },
  ]

  return (
    <div className="min-h-screen flex" style={{ background: '#f1f5f9' }}>
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-14"
           style={{ background: 'linear-gradient(165deg, #f8fafc 0%, #c8d2e6 55%, #f1f5f9 100%)', borderRight: `1px solid ${PANEL.border}` }}>
        <div>
          <img src="/logo.png" alt="3FPT" style={{ height: 52, width: 'auto', display: 'block' }} />
        </div>

        <div>
          <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 42, color: PANEL.heading, lineHeight: 1.15, marginBottom: 20 }}>
            Plateforme<br />
            <span style={{ color: '#1a408c' }}>Décisionnelle</span>
          </div>
          <p style={{ fontSize: 15, color: PANEL.muted, lineHeight: 1.7, maxWidth: 380 }}>
            Accédez aux données de la formation professionnelle et de l'emploi au Sénégal pour orienter les décisions stratégiques.
          </p>

          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {features.map(({ Icon: IconComp, label, desc }, i) => (
              <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(26, 64, 140, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <IconComp size={20} style={{ color: '#1a408c' }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: PANEL.text }}>{label}</div>
                  <div style={{ fontSize: 11, color: PANEL.muted, marginTop: 2 }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p style={{ fontSize: 11, color: '#94a3b8' }}>
          © {new Date().getFullYear()} 3FPT — Usage interne uniquement
        </p>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8"
           style={{ background: '#f1f5f9', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 24, right: 24 }}>
          <button onClick={toggleLang} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 14px', background: PANEL.bg,
            border: `1px solid ${PANEL.border}`, borderRadius: 8,
            color: PANEL.text, fontSize: 12, fontWeight: 600, cursor: 'pointer'
          }}>
            <Globe size={13} />
            {i18n.language.startsWith('fr') ? 'EN' : 'FR'}
          </button>
        </div>

        <div style={{ width: '100%', maxWidth: 380 }}>
          <div className="lg:hidden mb-8">
            <img src="/logo.png" alt="3FPT" style={{ height: 44, width: 'auto' }} />
          </div>

          <div style={{ marginBottom: 8 }}>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: PANEL.heading }}>
              Connexion
            </div>
            <p style={{ fontSize: 13, color: PANEL.muted, marginTop: 6 }}>
              Accès réservé aux agents autorisés
            </p>
          </div>

          <div style={{ height: 1, background: PANEL.border, margin: '24px 0' }} />

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: PANEL.text, marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Adresse email
              </label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@3fpt.sn"
                required
                autoFocus
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: PANEL.text, marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Mot de passe
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="input"
                  style={{ paddingRight: 40 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mot de passe"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: PANEL.muted, cursor: 'pointer', padding: 0 }}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: 'rgba(225, 29, 72, 0.08)', border: '1px solid rgba(225, 29, 72, 0.25)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#be123c', display: 'flex', gap: 8, alignItems: 'center' }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: 4, opacity: loading ? 0.7 : 1 }}>
              {loading ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <svg style={{ animation: 'spin 1s linear infinite', width: 16, height: 16 }} fill="none" viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Connexion en cours…
                </span>
              ) : 'Se connecter'}
            </button>
          </form>

          <div style={{ marginTop: 32, padding: '14px', background: PANEL.slab, border: `1px solid ${PANEL.border}`, borderRadius: 10 }}>
            <div style={{ fontSize: 11, color: PANEL.muted, lineHeight: 1.6, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Lock size={14} style={{ flexShrink: 0, marginTop: 2, color: '#64748b' }} />
              <span>Cette plateforme contient des données sensibles sur l'emploi et la formation. Tout accès non autorisé est interdit.</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
