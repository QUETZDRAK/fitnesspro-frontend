import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { GoogleAuth } from '../../components/auth/GoogleAuth'
import { Button } from '../../components/ui/Button'
import { RoleCards } from '../../components/ui/RoleCards'
import { TextField } from '../../components/ui/TextField'
import { ApiError, api } from '../../lib/api'
import { registerSchema, type RegisterForm } from '../../lib/schemas'

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState, watch, setValue } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema), defaultValues: { role: 'student' } })
  const role = watch('role'); const birth = watch('birth_date')
  const minor = !!birth && (Date.now() - new Date(birth).getTime()) / 31557600000 < 18

  const onSubmit = handleSubmit(async ({ name, email, password, role, birth_date, guardian_name, guardian_consent, commission_accept }) => {
    setError(null)
    try {
      await api('/auth/register', { method: 'POST', body: { name, email, password, role, accept: true, commission_accept: role === 'coach' ? !!commission_accept : undefined, birth_date: birth_date || null, guardian_name: minor ? guardian_name : null, guardian_consent: minor ? !!guardian_consent : null } })
      setDone(true)
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Ocurrió un error inesperado.') }
  })

  if (done) return <AuthLayout title="Revisa tu correo"><p>Si el correo es válido, te enviamos un enlace para confirmar tu cuenta.</p><Link to="/login">Ir a iniciar sesión</Link></AuthLayout>
  const e = formState.errors
  return (
    <AuthLayout title="Crear cuenta">
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Nombre completo" autoComplete="name" error={e.name?.message} {...register('name')} />
        <TextField label="Correo electrónico" type="email" autoComplete="email" error={e.email?.message} {...register('email')} />
        <RoleCards value={role} onChange={(v) => setValue('role', v, { shouldDirty: true })} />
        <TextField label="Fecha de nacimiento (opcional)" type="date" {...register('birth_date')} />
        {minor && <>
          <div className="alert alert-error">Eres menor de edad: se requiere el consentimiento de tu madre, padre o tutor. Los coaches deben ser mayores de edad.</div>
          <TextField label="Nombre del tutor" {...register('guardian_name')} />
          <div className="field"><label className="check"><input type="checkbox" {...register('guardian_consent')} /> Mi tutor autoriza el uso de la plataforma y la comunicación con entrenadores.</label></div>
        </>}
        <TextField label="Contraseña" type="password" autoComplete="new-password" error={e.password?.message} {...register('password')} />
        <TextField label="Confirmar contraseña" type="password" autoComplete="new-password" error={e.confirm?.message} {...register('confirm')} />
        {role === 'coach' && <div className="field"><label className="check"><input type="checkbox" {...register('commission_accept')} /> Acepto que, después de mi mes de prueba (hasta 5 alumnos y sin comisión), FITNESS PRO retenga una comisión de cada pago de mis alumnos. Se descuenta automáticamente.</label>
          {e.commission_accept && <p className="field-error" role="alert">{e.commission_accept.message}</p>}</div>}
        <div className="field"><label className="check"><input type="checkbox" {...register('accept')} /> Acepto los términos de uso y el aviso de privacidad.</label>
          {e.accept && <p className="field-error" role="alert">{e.accept.message}</p>}</div>
        <Button type="submit" block loading={formState.isSubmitting}>Crear cuenta</Button>
      </form>
      <GoogleAuth />
      <p className="auth-foot">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
    </AuthLayout>
  )
}
