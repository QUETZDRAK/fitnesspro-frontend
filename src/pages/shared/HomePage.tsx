import { Card, EmptyState } from '../../components/ui/Card'
import type { Role } from '../../config/navigation'
import { useAuth } from '../../stores/auth'

const WIDGETS: Record<Role, { title: string; phase: number }[]> = {
  student: [
    { title: 'Rutina de hoy', phase: 6 }, { title: 'Coach contratado', phase: 5 },
    { title: 'Progreso semanal', phase: 12 }, { title: 'Próxima sesión', phase: 11 },
    { title: 'Membresía', phase: 8 }, { title: 'Notificaciones', phase: 10 },
  ],
  coach: [
    { title: 'Alumnos activos', phase: 5 }, { title: 'Próximos entrenamientos', phase: 11 },
    { title: 'Certificaciones', phase: 4 }, { title: 'Membresías', phase: 8 },
    { title: 'Ingresos', phase: 9 }, { title: 'Mensajes', phase: 11 },
  ],
  admin: [
    { title: 'Certificados por revisar', phase: 4 }, { title: 'Pagos', phase: 8 },
    { title: 'Reportes', phase: 14 }, { title: 'Actividad del sistema', phase: 15 },
  ],
}

// Sin datos de ejemplo: cada tarjeta indica cuándo se conectará a datos reales.
export default function HomePage({ role }: { role: Role }) {
  const user = useAuth((s) => s.user)
  return (
    <>
      <h1>Hola, {user?.name.split(' ')[0]}</h1>
      <p>Tu panel se irá activando conforme se completen las fases del proyecto.</p>
      <div className="grid">
        {WIDGETS[role].map((w) => (
          <Card key={w.title} title={w.title}>
            <EmptyState>Disponible en la Fase {w.phase}.</EmptyState>
          </Card>
        ))}
      </div>
    </>
  )
}
