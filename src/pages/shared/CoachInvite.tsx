import { Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../../stores/auth'

// Destino del código QR de un coach (/c/<slug>): recuerda al coach y lleva al alumno a registrarse o a su perfil.
export function CoachInvite() {
  const { slug = '' } = useParams(); const user = useAuth((s) => s.user)
  if (!/^[a-z0-9-]{2,60}$/i.test(slug)) return <Navigate to="/login" replace />
  try { localStorage.setItem('fp-ref-coach', slug) } catch { /* modo privado */ }
  if (user?.role === 'student') return <Navigate to={`/alumno/coach/${slug}`} replace />
  if (user) return <Navigate to="/" replace />
  return <Navigate to="/registro" replace />
}
