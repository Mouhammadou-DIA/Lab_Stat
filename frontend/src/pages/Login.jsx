import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Globe } from 'lucide-react'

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

  return (
    <div className="min-h-screen flex" style={{ background: '#0f1623' }}>
      {/* Panneau gauche — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-14"
           style={{ background: 'linear-gradient(160deg, #161e2e 0%, #0f1623 100%)', borderRight: '1px solid #2a3650' }}>
        <div className="flex items-center gap-3">
          <div style={{ width: 44, height: 44, background: '#e8a020', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: '#000' }}>
            SN
          </div>
          <div>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#fff' }}>3FPT</div>
            <div style={{ fontSize: 10, color: '#6b7a99', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Fonds Formation Prof. & Technique</div>
          </div>
        </div>

        <div>
          <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 42, color: '#fff', lineHeight: 1.15, marginBottom: 20 }}>
            Plateforme<br />
            <span style={{ color: '#e8a020' }}>Décisionnelle</span>
          </div>
          <p style={{ fontSize: 15, color: '#6b7a99', lineHeight: 1.7, maxWidth: 380 }}>
            Accédez aux données de la formation professionnelle et de l'emploi au Sénégal pour orienter les décisions stratégiques.
          </p>

          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { icon: '🗺️', label: 'Analyse territoriale', desc: 'Vue nationale, régionale et départementale' },
              { icon: '📊', label: 'Adéquation formation-emploi', desc: 'Identifier les gaps et tensions par territoire' },
              { icon: '🎯', label: 'Indicateurs NEET', desc: 'Cibler les zones prioritaires d\'intervention' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{ fontSize: 20, lineHeight: 1 }}>{item.icon}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#d8e0f0' }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 2 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p style={{ fontSize: 11, color: '#3a4a60' }}>
          © {new Date().getFullYear()} 3FPT — Usage interne uniquement
        </p>
      </div>

      {/* Panneau droit — formulaire */}
      <div className="flex-1 flex flex-col items-center justify-center p-8"
           style={{ background: '#0f1623', position: 'relative' }}>
        {/* Lang toggle */}
        <div style={{ position: 'absolute', top: 24, right: 24 }}>
          <button onClick={toggleLang} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 14px', background: '#161e2e',
            border: '1px solid #2a3650', borderRadius: 8,
            color: '#d8e0f0', fontSize: 12, fontWeight: 600, cursor: 'pointer'
          }}>
            <Globe size={13} />
            {i18n.language.startsWith('fr') ? 'EN' : 'FR'}
          </button>
        </div>

        <div style={{ width: '100%', maxWidth: 380 }}>
          {/* Logo mobile */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div style={{ width: 36, height: 36, background: '#e8a020', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, color: '#000' }}>SN</div>
            <span style={{ fontWeight: 700, color: '#fff' }}>3FPT</span>
          </div>

          <div style={{ marginBottom: 8 }}>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, color: '#fff' }}>
              Connexion
            </div>
            <p style={{ fontSize: 13, color: '#6b7a99', marginTop: 6 }}>
              Accès réservé aux agents autorisés
            </p>
          </div>

          <div style={{ height: 1, background: '#2a3650', margin: '24px 0' }} />

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#d8e0f0', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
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
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#d8e0f0', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Mot de passe
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="input"
                  style={{ paddingRight: 40 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#6b7a99', cursor: 'pointer', padding: 0 }}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: 'rgba(224,92,92,0.1)', border: '1px solid rgba(224,92,92,0.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#e05c5c', display: 'flex', gap: 8, alignItems: 'center' }}>
                <span>⚠</span> {error}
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
              ) : 'Se connecter →'}
            </button>
          </form>

          <div style={{ marginTop: 32, padding: '14px', background: '#161e2e', border: '1px solid #2a3650', borderRadius: 10 }}>
            <div style={{ fontSize: 11, color: '#6b7a99', lineHeight: 1.6 }}>
              🔒 Cette plateforme contient des données sensibles sur l'emploi et la formation. Tout accès non autorisé est interdit.
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
