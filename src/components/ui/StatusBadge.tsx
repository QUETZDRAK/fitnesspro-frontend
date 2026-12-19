// Colores de estado independientes de la marca: verde aprobado, rojo rechazado, ámbar pendiente.
export type Status = 'pending' | 'in_review' | 'approved' | 'rejected' | 'expired' | 'needs_update'

const MAP: Record<Status, { label: string; tone: 'ok' | 'bad' | 'wait' | 'neutral' }> = {
  pending: { label: 'Pendiente', tone: 'wait' },
  in_review: { label: 'En revisión', tone: 'wait' },
  approved: { label: 'Aprobado', tone: 'ok' },
  rejected: { label: 'Rechazado', tone: 'bad' },
  expired: { label: 'Vencido', tone: 'bad' },
  needs_update: { label: 'Requiere actualización', tone: 'wait' },
}

export function StatusBadge({ status }: { status: Status }) {
  const { label, tone } = MAP[status]
  return <span className={`badge badge-${tone}`}>{label}</span>
}
