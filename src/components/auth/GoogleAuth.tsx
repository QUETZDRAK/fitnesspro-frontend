import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROLE_BASE, type Role } from '../../config/navigation'
import { ApiError, api } from '../../lib/api'
import { useAuth, type SessionUser } from '../../stores/auth'
import { Button } from '../ui/Button'
import { RoleCards } from '../ui/RoleCards'

// Inicio de sesión con Google (Google Identity Services). Solo aparece si VITE_GOOGLE_CLIENT_ID está configurado.
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
interface GoogleRes { data?: { token: string; user: SessionUser & { role: Role }; mfa_setup_required: boolean }; needs_role?: boolean; email?: string; name?: string }
declare global { interface Window { google?: any } }

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve()
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true
    s.onload = () => resolve(); s.onerror = () => reject(new Error('No se pudo cargar Google'))
    document.head.appendChild(s)
  })
}

export function GoogleAuth() {
  const box = useRef<HTMLDivElement>(null)
  const setSession = useAuth((s) => s.setSession); const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ credential: string; email?: string } | null>(null)
  const [role, setRole] = useState<'student' | 'coach'>('student'); const [adult, setAdult] = useState(false); const [accept, setAccept] = useState(false); const [commission, setCommission] = useState(false); const [busy, setBusy] = useState(false)

  const send = async (credential: string, extra: object = {}) => {
    setError(null); setBusy(true)
    try {
      const res = await api<GoogleRes>('/auth/google', { method: 'POST', body: { credential, device_name: navigator.userAgent.slice(0, 80), ...extra } })
      if (res.needs_role) { setPending({ credential, email: res.email }); return }
      if (res.data) { setSession(res.data.user, res.data.token, res.data.mfa_setup_required); navigate(ROLE_BASE[res.data.user.role], { replace: true }) }
    } catch (e) { setError(e instanceof ApiError ? e.message : 'No se pudo iniciar con Google.') } finally { setBusy(false) }
  }

  useEffect(() => {
    if (!CLIENT_ID) return
    let alive = true
    loadScript().then(() => {
      if (!alive || !box.current) return
      window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: (r: { credential: string }) => { void send(r.credential) }, ux_mode: 'popup' })
      window.google.accounts.id.renderButton(box.current, { theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'continue_with', logo_alignment: 'left', width: Math.min(360, box.current.clientWidth || 360) })
    }).catch(() => setError('No se pudo cargar el inicio con Google.'))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!CLIENT_ID) return (
    <div className="google-auth"><div className="or-sep"><span>o</span></div>
      <Button block variant="ghost" disabled title="Falta configurar el ID de cliente de Google">Continuar con Google · próximamente</Button></div>
  )
  return (
    <div className="google-auth">
      <div className="or-sep"><span>o</span></div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {pending ? (
        <div>
          <p>Casi listo. Cuenta de Google: <strong>{pending.email}</strong></p>
          <RoleCards value={role} onChange={setRole} />
          <div className="field"><label className="check"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> Soy mayor de 18 años.</label></div>
          <div className="field"><label className="check"><input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} /> Acepto los términos de uso y el aviso de privacidad.</label></div>
          {role === 'coach' && <div className="field"><label className="check"><input type="checkbox" checked={commission} onChange={(e) => setCommission(e.target.checked)} /> Acepto la comisión de FITNESS PRO sobre los pagos de mis alumnos (después de mi mes de prueba).</label></div>}
          <Button block loading={busy} disabled={!adult || !accept || (role === 'coach' && !commission)} onClick={() => void send(pending.credential, { role, adult, accept, commission_accept: role === 'coach' ? commission : undefined })}>Crear mi cuenta</Button>
        </div>
      ) : <div ref={box} className="google-btn" />}
    </div>
  )
}
