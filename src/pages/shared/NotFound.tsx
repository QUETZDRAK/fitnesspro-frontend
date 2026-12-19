import { Link } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'

export default function NotFound() {
  return (
    <AuthLayout title="Página no encontrada">
      <p>La dirección que buscas no existe.</p>
      <Link to="/login">Volver al inicio</Link>
    </AuthLayout>
  )
}
