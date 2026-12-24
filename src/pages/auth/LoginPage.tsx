import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { GoogleAuth } from '../../components/auth/GoogleAuth'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { ROLE_BASE, type Role } from '../../config/navigation'
import { ApiError, api } from '../../lib/api'
import { loginSchema, type LoginForm } from '../../lib/schemas'
import { useAuth, type SessionUser } from '../../stores/auth'

interface LoginResponse { data: { token: string; user: SessionUser & { role: Role }; mfa_setup_required: boolean } }

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [needOtp, setNeedOtp] = useState(false)
  const [otp, setOtp] = useState('')
  const [params] = useSearchParams()
  const setSession = useAuth((s) => s.setSession)
  const navigate = useNavigate()
  const { register, handleSubmit, formState } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      const res = await api<LoginResponse>('/auth/login', { method: 'POST', body: { ...values, ...(needOtp ? { otp } : {}), device_name: navigator.userAgent.slice(0, 80) } })
      setSession(res.data.user, res.data.token, res.data.mfa_setup_required)
      navigate(res.data.mfa_setup_required ? '/mfa' : ROLE_BASE[res.data.user.role], { replace: true })
    } catch (e) {
      if (e instanceof ApiError && e.data.mfa_required) setNeedOtp(true)
      setError(e instanceof ApiError ? e.message : 'Ocurrió un error inesperado.')
    }
  })

  return (
    <AuthLayout title="Iniciar sesión">
      {params.get('verificado') && <div className="alert alert-ok" role="status">Correo verificado. Ya puedes iniciar sesión.</div>}
      {params.get('restablecida') && <div className="alert alert-ok" role="status">Contraseña restablecida. Inicia sesión.</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Correo electrónico" type="email" autoComplete="email" error={formState.errors.email?.message} {...register('email')} />
        <TextField label="Contraseña" type="password" autoComplete="current-password" error={formState.errors.password?.message} {...register('password')} />
        {needOtp && <TextField label="Código de verificación (6 dígitos)" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value)} />}
        <Button type="submit" block loading={formState.isSubmitting}>Entrar</Button>
      </form>
      <GoogleAuth />
      <p className="auth-foot"><Link to="/recuperar">¿Olvidaste tu contraseña?</Link></p>
      <p className="auth-foot">¿No tienes cuenta? <Link to="/registro">Regístrate</Link></p>
    </AuthLayout>
  )
}
