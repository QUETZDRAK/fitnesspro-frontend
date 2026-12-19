import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Flash, SchemaForm } from '../../components/ui/Kit'
import { ApiError, api } from '../../lib/api'
import { useAction } from '../../lib/hooks'
import { QRCodeBox } from '../../components/ui/QR'
import { useAuth } from '../../stores/auth'
import { ROLE_BASE } from '../../config/navigation'

export function ForgotPage() {
  const { busy, msg, run } = useAction()
  return (
    <AuthLayout title="Recuperar contraseña">
      <Flash msg={msg} />
      <SchemaForm fields={[{ name: 'email', label: 'Correo electrónico', type: 'email', required: true }]} submitLabel="Enviar instrucciones" busy={busy}
        onSubmit={(v) => run(() => api('/auth/forgot-password', { method: 'POST', body: v }), 'Si la cuenta existe, enviamos instrucciones a tu correo.')} />
      <p className="auth-foot"><Link to="/login">Volver</Link></p>
    </AuthLayout>
  )
}

export function ResetPage() {
  const [p] = useSearchParams(); const nav = useNavigate(); const { busy, msg, run } = useAction()
  const [errs, setErrs] = useState<Record<string, string[]>>({})
  return (
    <AuthLayout title="Nueva contraseña">
      <Flash msg={msg} />
      <SchemaForm fields={[{ name: 'password', label: 'Nueva contraseña (mín. 10, letras y números)', type: 'password', required: true }, { name: 'password_confirmation', label: 'Confirmar contraseña', type: 'password', required: true }]}
        submitLabel="Restablecer" busy={busy} fieldErrors={errs}
        onSubmit={async (v) => { try { await api('/auth/reset-password', { method: 'POST', body: { ...v, token: p.get('token'), email: p.get('email') } }); nav('/login?restablecida=1') } catch (e) { if (e instanceof ApiError) setErrs(e.fieldErrors); await run(() => Promise.reject(e)) } }} />
    </AuthLayout>
  )
}

/** Los administradores deben activar MFA antes de operar. */
export function MfaSetupPage() {
  const user = useAuth((s) => s.user); const clear = useAuth((s) => s.clear); const nav = useNavigate()
  const { busy, msg, run } = useAction()
  const [secret, setSecret] = useState<{ secret: string; otpauth_uri: string } | null>(null)
  if (!user) return null
  return (
    <AuthLayout title="Activa la verificación en dos pasos">
      <p>Por seguridad, las cuentas de administrador requieren un código de una app autenticadora (Google Authenticator, Authy, etc.).</p>
      <Flash msg={msg} />
      {!secret ? <button className="btn btn-primary btn-block" disabled={busy} onClick={async () => { const r = await run(() => api<{ data: any }>('/auth/mfa/setup', { method: 'POST' })); if (r) setSecret(r.data) }}>Generar código secreto</button>
        : <>
          <QRCodeBox uri={secret.otpauth_uri} />
          <p>Clave manual: <code>{secret.secret}</code></p>
          <SchemaForm fields={[{ name: 'code', label: 'Código de 6 dígitos', required: true }]} submitLabel="Confirmar y activar" busy={busy}
            onSubmit={async (v) => { const ok = await run(() => api('/auth/mfa/confirm', { method: 'POST', body: v })); if (ok !== null) { clear(); nav(`/login`) } }} />
        </>}
      <p className="auth-foot"><button className="btn btn-ghost" onClick={() => { clear(); nav('/login') }}>Cancelar</button></p>
      <small className="muted">{ROLE_BASE.admin}</small>
    </AuthLayout>
  )
}
