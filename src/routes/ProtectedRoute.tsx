import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ROLE_BASE, type Role } from '../config/navigation'
import { useAuth } from '../stores/auth'

// Barrera de UX. La autorización real se aplica siempre en el backend.
export function ProtectedRoute({ role }: { role: Role }) {
  const user = useAuth((s) => s.user)
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role !== role) return <Navigate to={ROLE_BASE[user.role]} replace />
  return <Outlet />
}
