import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState } from '../../components/ui/Card'
import { Confirm, DataTable, Flash, Loading, Modal, Page, Pager, SchemaForm, Stat } from '../../components/ui/Kit'
import { StatusBadge, type Status } from '../../components/ui/StatusBadge'
import { api, download, fdate, money } from '../../lib/api'
import { useAction, useFetch } from '../../lib/hooks'

const opts = (pairs: string[][]) => pairs.map(([value, label]) => ({ value, label }))

export function AdminHome() {
  const { data, loading, error } = useFetch<any>('/admin/dashboard'); const d = data?.data
  return (
    <Page title="Panel de administración"><Loading loading={loading} error={error}>{d && <>
      <div className="stats"><Stat label="Usuarios" value={d.users} /><Stat label="Coaches" value={d.coaches} /><Stat label="Coaches verificados" value={d.coaches_verified} /><Stat label="Alumnos activos" value={d.students_active} />
        <Stat label="Certificados pendientes" value={d.certs_pending} /><Stat label="Certificados vencidos" value={d.certs_expired} /><Stat label="Solicitudes de coach" value={d.applications_pending} /><Stat label="Membresías activas" value={d.memberships_active} />
        <Stat label="Membresías vencidas" value={d.memberships_expired} /><Stat label="Pagos aprobados" value={d.payments_approved} /><Stat label="Ingresos" value={money(d.income_cents)} /><Stat label="Comisiones" value={money(d.commissions_cents)} />
        <Stat label="Retiros pendientes" value={d.payouts_pending} /><Stat label="Reportes abiertos" value={d.reports_open} /><Stat label="Actividad (7 d)" value={d.activity_7d} /></div>
      <Card title="Registros últimos 30 días">{d.signups_30d.length ? <DataTable rows={d.signups_30d.map((x: any, i: number) => ({ id: i, ...x }))} cols={[{ key: 'd', label: 'Día' }, { key: 'n', label: 'Altas' }]} /> : <EmptyState>Sin registros recientes.</EmptyState>}</Card></>}</Loading></Page>
  )
}

export function UsersPage() {
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/admin/users?page=${page}&q=${encodeURIComponent(q)}&status=${status}`); const { busy, msg, run } = useAction(); const [sus, setSus] = useState<any>(null)
  return (
    <Page title="Usuarios"><Flash msg={msg} />
      <div className="filters"><div className="field"><label>Buscar<input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} /></label></div>
        <div className="field"><label>Estado<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">Todos</option><option value="active">Activos</option><option value="pending">Pendientes</option><option value="suspended">Suspendidos</option></select></label></div></div>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'email', label: 'Correo' }, { key: 'first_name', label: 'Nombre', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'role', label: 'Rol' }, { key: 'status', label: 'Estado' }, { key: 'last_login_at', label: 'Último acceso', render: (r: any) => fdate(r.last_login_at) },
        { key: 'a', label: '', render: (r: any) => r.status === 'suspended' ? <Button variant="ghost" onClick={() => void run(async () => { await api(`/admin/users/${r.id}/status`, { method: 'POST', body: { status: 'active' } }); reload() }, 'Cuenta reactivada.')}>Reactivar</Button> : <Button variant="ghost" onClick={() => setSus(r)}>Suspender</Button> }]} /><Pager meta={data} onPage={setPage} /></Loading>
      {sus && <Modal title={`Suspender a ${sus.email}`} onClose={() => setSus(null)}><SchemaForm busy={busy} submitLabel="Suspender" fields={[{ name: 'reason', label: 'Motivo (se registra en auditoría)', type: 'textarea', required: true }]}
        onSubmit={async (v) => { if (await run(() => api(`/admin/users/${sus.id}/status`, { method: 'POST', body: { status: 'suspended', reason: v.reason } }), 'Cuenta suspendida y sesiones cerradas.') !== null) { setSus(null); reload() } }} /></Modal>}
    </Page>
  )
}

export function CoachesAdminPage({ onlyPending = false }: { onlyPending?: boolean }) {
  const [status, setStatus] = useState(onlyPending ? 'submitted' : ''); const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/admin/coach-applications?page=${page}&status=${status}`); const { busy, msg, run } = useAction(); const [act, setAct] = useState<any>(null); const [badge, setBadge] = useState<any>(null)
  return (
    <Page title={onlyPending ? 'Verificaciones de coaches' : 'Coaches'}><Flash msg={msg} />
      <div className="field" style={{ maxWidth: 240 }}><label>Estado<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">Todos</option>{['draft', 'submitted', 'approved', 'rejected', 'suspended'].map((s) => <option key={s} value={s}>{s}</option>)}</select></label></div>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'first_name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'email', label: 'Correo' }, { key: 'application_status', label: 'Solicitud' }, { key: 'is_public', label: 'Público', render: (r: any) => (r.is_public ? 'Sí' : 'No') }, { key: 'rank', label: 'Rango' },
        { key: 'a', label: '', render: (r: any) => <div className="row"><Button variant="ghost" onClick={() => setAct(r)}>Decisión</Button><Button variant="ghost" onClick={() => setBadge(r)}>Insignias</Button></div> }]} /><Pager meta={data} onPage={setPage} /></Loading>
      {act && <Modal title={`Decisión sobre ${act.first_name}`} onClose={() => setAct(null)}><p className="muted">Para aprobar, el coach debe tener al menos una certificación aprobada.</p><SchemaForm busy={busy} submitLabel="Registrar decisión" fields={[{ name: 'decision', label: 'Decisión', type: 'select', required: true, options: opts([['approve', 'Aprobar'], ['reject', 'Rechazar'], ['suspend', 'Suspender'], ['reinstate', 'Reactivar']]) }, { name: 'note', label: 'Motivo / nota (obligatorio salvo aprobar)', type: 'textarea' }]}
        onSubmit={async (v) => { if (await run(() => api(`/admin/coaches/${act.id}/decision`, { method: 'POST', body: v }), 'Decisión registrada y notificada.') !== null) { setAct(null); reload() } }} /></Modal>}
      {badge && <Modal title={`Insignias de ${badge.first_name}`} onClose={() => setBadge(null)}><p className="muted">Solo se otorga con evidencia registrada. “Coach verificado” y “Certificaciones verificadas” se asignan automáticamente.</p><SchemaForm busy={busy} submitLabel="Aplicar" fields={[{ name: 'badge', label: 'Insignia', type: 'select', required: true, options: opts([['identidad_verificada', 'Identidad verificada'], ['coach_destacado', 'Coach destacado'], ['trayectoria_reconocida', 'Trayectoria reconocida']]) }, { name: 'evidence', label: 'Evidencia / sustento (mín. 10 caracteres)', type: 'textarea', required: true }, { name: 'revoke', label: 'Retirar insignia', type: 'checkbox' }]}
        onSubmit={async (v) => { if (await run(() => api(`/admin/coaches/${badge.id}/badges`, { method: 'POST', body: { ...v, revoke: !!v.revoke } }), 'Insignia actualizada.') !== null) setBadge(null) }} /></Modal>}
    </Page>
  )
}

export function CertificatesPage() {
  const [status, setStatus] = useState(''); const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/admin/certifications?page=${page}&status=${status}`); const { busy, msg, run } = useAction(); const [rv, setRv] = useState<any>(null); const hist = useFetch<any>(rv ? `/admin/certifications/${rv.id}/history` : null, [rv?.id])
  return (
    <Page title="Certificados"><Flash msg={msg} />
      <div className="field" style={{ maxWidth: 240 }}><label>Estado<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">Pendientes y en revisión</option>{['approved', 'rejected', 'expired', 'needs_update'].map((s) => <option key={s} value={s}>{s}</option>)}</select></label></div>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="No hay documentos en esta cola." cols={[{ key: 'first_name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'name', label: 'Documento' }, { key: 'issuer', label: 'Institución' }, { key: 'certificate_number', label: 'Folio' }, { key: 'expires_on', label: 'Vence' }, { key: 'status', label: 'Estado', render: (r: any) => <StatusBadge status={r.status as Status} /> },
        { key: 'a', label: '', render: (r: any) => <div className="row"><Button variant="ghost" onClick={() => void download(`/certifications/${r.id}/file`, `certificado-${r.id}`)}>Ver archivo</Button><Button variant="ghost" onClick={() => setRv(r)}>Revisar</Button></div> }]} /><Pager meta={data} onPage={setPage} /></Loading>
      {rv && <Modal title={`Revisar: ${rv.name}`} onClose={() => setRv(null)}><p className="muted">Un documento cargado no se considera auténtico hasta verificarlo (idealmente con la institución emisora). SHA-256: <code>{rv.file_sha256?.slice(0, 16)}…</code></p>
        {rv.status === 'pending' && <Button variant="ghost" loading={busy} onClick={async () => { if (await run(() => api(`/admin/certifications/${rv.id}/decision`, { method: 'POST', body: { decision: 'start_review' } }), 'Marcado en revisión.') !== null) { setRv(null); reload() } }}>Iniciar revisión</Button>}
        <SchemaForm busy={busy} submitLabel="Registrar decisión" fields={[{ name: 'decision', label: 'Decisión', type: 'select', required: true, options: opts([['approve', 'Aprobar'], ['reject', 'Rechazar'], ['needs_update', 'Solicitar actualización']]) }, { name: 'note', label: 'Motivo / indicaciones (obligatorio al rechazar o pedir actualización)', type: 'textarea' }, { name: 'institution_verified', label: 'Verifiqué el documento con la institución emisora', type: 'checkbox' }]}
          onSubmit={async (v) => { if (await run(() => api(`/admin/certifications/${rv.id}/decision`, { method: 'POST', body: { ...v, institution_verified: !!v.institution_verified } }), 'Decisión registrada y notificada.') !== null) { setRv(null); reload() } }} />
        <h3>Historial</h3><DataTable rows={hist.data?.data ?? []} cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'to_status', label: 'Estado' }, { key: 'note', label: 'Nota' }]} /></Modal>}
    </Page>
  )
}

export function AdminMembershipsPage() {
  const [page, setPage] = useState(1); const { data, loading, error } = useFetch<any>(`/admin/memberships?page=${page}`)
  return <Page title="Membresías"><Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'student', label: 'Alumno' }, { key: 'coach_first', label: 'Coach', render: (r: any) => `${r.coach_first} ${r.coach_last}` }, { key: 'plan', label: 'Plan' }, { key: 'price_cents_snapshot', label: 'Precio', render: (r: any) => money(r.price_cents_snapshot) }, { key: 'status', label: 'Estado' }, { key: 'ends_at', label: 'Vence', render: (r: any) => fdate(r.ends_at) }]} /><Pager meta={data} onPage={setPage} /></Loading></Page>
}

export function TransactionsPage() {
  const [page, setPage] = useState(1); const [status, setStatus] = useState(''); const { data, loading, error, reload } = useFetch<any>(`/admin/payments?page=${page}&status=${status}`); const ov = useFetch<any>('/admin/finance/overview'); const { msg, run } = useAction()
  return (
    <Page title="Transacciones"><Flash msg={msg} />{ov.data?.data && <div className="stats"><Stat label="Ingresos brutos" value={money(ov.data.data.gross_cents)} /><Stat label="Comisión plataforma" value={money(ov.data.data.platform_cents)} /><Stat label="Reembolsado" value={money(ov.data.data.refunded_cents)} /><Stat label="Retiros pendientes" value={ov.data.data.payouts_pending} /></div>}
      <div className="field" style={{ maxWidth: 240 }}><label>Estado<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">Todos</option>{['pending', 'approved', 'rejected', 'refunded', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}</select></label></div>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'id', label: '#' }, { key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'first_name', label: 'Pagador', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'provider', label: 'Proveedor' }, { key: 'provider_payment_id', label: 'ID proveedor' }, { key: 'amount_cents', label: 'Importe', render: (r: any) => money(r.amount_cents) }, { key: 'status', label: 'Estado' },
        { key: 'a', label: '', render: (r: any) => r.status === 'approved' && <Button variant="ghost" onClick={async () => { const reason = window.prompt('Motivo del reembolso (mín. 5 caracteres):'); if (reason) await run(async () => { await api(`/admin/payments/${r.id}/refund`, { method: 'POST', body: { reason } }); reload() }, 'Reembolso registrado. Ejecútalo también en el panel del proveedor si aplica.') }}>Reembolsar</Button> }]} /><Pager meta={data} onPage={setPage} /></Loading>
    </Page>
  )
}

const MODE: Record<string, string> = { trial: 'En prueba', charging: 'Cobrando comisión', exempt: 'Sin comisión', pending_acceptance: 'Prueba terminada: falta aceptar' }
const pctBps = (bps: number) => `${(bps / 100).toLocaleString('es-MX', { maximumFractionDigits: 2 })} %`

// Cobro por coach: cobrar o no la comisión, extender o terminar la prueba y cambiar el límite de alumnos de la prueba.
export function CoachBillingPage() {
  const { data, loading, error, reload } = useFetch<any>('/admin/coach-billing'); const [sel, setSel] = useState<any>(null)
  return (
    <Page title="Cobro a coaches">
      <p className="muted">Cada coach nuevo tiene un mes de prueba tras ser aprobado: hasta 5 alumnos y sin comisión. Al terminar, debe tener aceptada la comisión y se le descuenta de cada pago. Aquí puedes exentar a un coach, extender o terminar su prueba y cambiar su límite. La comisión general y las personalizadas se cambian en «Comisiones».</p>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Aún no hay coaches registrados." cols={[
        { key: 'name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'email', label: 'Correo' },
        { key: 'mode', label: 'Estado', render: (r: any) => MODE[r.billing.mode] ?? r.billing.mode },
        { key: 'students', label: 'Alumnos activos', render: (r: any) => r.billing.mode === 'trial' ? `${r.billing.active_students} de ${r.billing.trial_student_limit}` : r.billing.active_students },
        { key: 'trial', label: 'Prueba hasta', render: (r: any) => r.billing.trial_ends_at ? fdate(r.billing.trial_ends_at) : '—' },
        { key: 'rate', label: 'Comisión hoy', render: (r: any) => pctBps(r.billing.effective_rate_bps) },
        { key: 'a', label: '', render: (r: any) => <Button variant="ghost" onClick={() => setSel(r)}>Gestionar</Button> }]} /></Loading>
      {sel && <BillingModal coach={sel} onClose={() => { setSel(null); reload() }} />}
    </Page>
  )
}

function BillingModal({ coach, onClose }: { coach: any; onClose: () => void }) {
  const { busy, msg, run } = useAction(); const [b, setB] = useState<any>(coach.billing); const [limit, setLimit] = useState(String(coach.billing.trial_student_limit))
  const save = (body: object, ok: string) => void run(async () => { const r = await api<any>(`/admin/coach-billing/${coach.id}`, { method: 'PUT', body }); setB(r.data) }, ok)
  return (
    <Modal title={`${coach.first_name} ${coach.last_name}`} onClose={onClose}><Flash msg={msg} />
      <p><strong>Estado:</strong> {MODE[b.mode]} · <strong>Comisión hoy:</strong> {pctBps(b.effective_rate_bps)} · <strong>Comisión después de la prueba:</strong> {pctBps(b.standard_rate_bps)}</p>
      <p className="muted">Alumnos activos: {b.active_students}{b.mode === 'trial' ? ` de ${b.trial_student_limit}` : ''} · Prueba hasta: {b.trial_ends_at ? fdate(b.trial_ends_at) : 'aún no inicia (empieza al aprobar al coach)'}</p>
      <h3>Comisión</h3>
      <div className="row">{b.commission_exempt
        ? <Button loading={busy} onClick={() => save({ commission_exempt: false }, 'Ahora se cobrará la comisión.')}>Volver a cobrar comisión</Button>
        : <Button variant="ghost" loading={busy} onClick={() => save({ commission_exempt: true }, 'Coach exento: no se le cobrará comisión.')}>No cobrar comisión a este coach</Button>}</div>
      <h3>Prueba</h3>
      <div className="row">
        <Button variant="ghost" loading={busy} onClick={() => save({ trial_days_from_now: Math.max(b.trial_days_left, 0) + 30 }, 'Prueba extendida 30 días.')}>Extender 30 días</Button>
        <Button variant="ghost" loading={busy} onClick={() => save({ trial_days_from_now: 0 }, 'La prueba terminó.')}>Terminar prueba ahora</Button></div>
      <div className="field"><label htmlFor="lim">Límite de alumnos durante la prueba</label><input id="lim" type="number" min={1} max={500} value={limit} onChange={(e) => setLimit(e.target.value)} /></div>
      <Button loading={busy} onClick={() => save({ trial_student_limit: Number(limit) }, 'Límite actualizado.')}>Guardar límite</Button>
    </Modal>
  )
}

export function CommissionsPage() {
  const { data, loading, error, reload } = useFetch<any>('/admin/commissions'); const { busy, msg, run } = useAction(); const d = data?.data
  return (
    <Page title="Comisiones"><Flash msg={msg} /><Loading loading={loading} error={error}>{d && <>
      <div className="stats"><Stat label="Comisión global" value={`${(d.global_rate_bps / 100).toFixed(2)} %`} /><Stat label="Total plataforma" value={money(d.totals.platform_cents)} /><Stat label="Total coaches" value={money(d.totals.coach_cents)} /><Stat label="Retención de saldo" value={`${d.hold_days} días`} /></div>
      <Card title="Cambiar comisión (aplica a pagos futuros)"><SchemaForm busy={busy} submitLabel="Aplicar" fields={[{ name: 'rate', label: 'Porcentaje (0-50)', type: 'number', required: true }, { name: 'coach_id', label: 'ID de coach (vacío = global)', type: 'number' }]}
        onSubmit={async (v) => { if (await run(() => api('/admin/commissions', { method: 'POST', body: { rate_bps: Math.round(Number(v.rate) * 100), coach_id: v.coach_id || undefined } }), 'Comisión actualizada.') !== null) reload() }} /></Card>
      <h2>Comisiones personalizadas</h2><DataTable rows={d.overrides.filter((o: any) => o.coach_id)} empty="Sin comisiones personalizadas." cols={[{ key: 'first_name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'rate_bps', label: 'Tasa', render: (r: any) => `${(r.rate_bps / 100).toFixed(2)} %` }, { key: 'effective_from', label: 'Desde', render: (r: any) => fdate(r.effective_from) }]} /></>}</Loading></Page>
  )
}

export function PayoutsPage() {
  const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/admin/payouts?page=${page}`); const { msg, run } = useAction()
  const act = (id: number, decision: string, extra: Record<string, string> = {}) => run(async () => { await api(`/admin/payouts/${id}/decision`, { method: 'POST', body: { decision, ...extra } }); reload() }, 'Retiro actualizado.')
  return (
    <Page title="Retiros"><Flash msg={msg} /><Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Sin solicitudes." cols={[{ key: 'first_name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'amount_cents', label: 'Monto', render: (r: any) => money(r.amount_cents) }, { key: 'requested_at', label: 'Solicitado', render: (r: any) => fdate(r.requested_at) }, { key: 'status', label: 'Estado' }, { key: 'provider_reference', label: 'Referencia' },
      { key: 'a', label: '', render: (r: any) => ['requested', 'approved'].includes(r.status) && <div className="row">{r.status === 'requested' && <Button variant="ghost" onClick={() => void act(r.id, 'approve')}>Aprobar</Button>}
        <Button variant="ghost" onClick={() => { const ref = window.prompt('Referencia de la transferencia (SPEI/depósito):'); if (ref) void act(r.id, 'pay', { reference: ref }) }}>Marcar pagado</Button>
        <Button variant="ghost" onClick={() => { const reason = window.prompt('Motivo del rechazo:'); if (reason) void act(r.id, 'reject', { reason }) }}>Rechazar</Button></div> }]} /><Pager meta={data} onPage={setPage} /></Loading></Page>
  )
}

export function ReportsPage() {
  const [status, setStatus] = useState(''); const { data, loading, error, reload } = useFetch<any>(`/admin/reports?status=${status}`); const { busy, msg, run } = useAction(); const [sel, setSel] = useState<any>(null); const ev = useFetch<any>(sel ? `/admin/reports/${sel.id}/events` : null, [sel?.id])
  return (
    <Page title="Reportes e incidencias"><Flash msg={msg} />
      <div className="field" style={{ maxWidth: 240 }}><label>Estado<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Abiertos</option>{['resolved', 'dismissed'].map((s) => <option key={s} value={s}>{s}</option>)}</select></label></div>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Sin reportes." cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'subject_type', label: 'Tipo' }, { key: 'reason', label: 'Motivo' }, { key: 'status', label: 'Estado' }, { key: 'a', label: '', render: (r: any) => <Button variant="ghost" onClick={() => setSel(r)}>Abrir</Button> }]} /></Loading>
      {sel && <Modal title={`Reporte #${sel.id}`} onClose={() => setSel(null)}><p>{sel.description}</p>
        <DataTable rows={ev.data?.data ?? []} cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'kind', label: 'Tipo' }, { key: 'note', label: 'Nota' }]} />
        <SchemaForm busy={busy} submitLabel="Registrar" fields={[{ name: 'action', label: 'Acción', type: 'select', required: true, options: opts([['comment', 'Comentario'], ['assign', 'Asignarme el caso'], ['close', 'Cerrar caso']]) }, { name: 'outcome', label: 'Resultado (al cerrar)', type: 'select', options: opts([['resolved', 'Resuelto'], ['dismissed', 'Desestimado']]) }, { name: 'note', label: 'Nota / decisión documentada', type: 'textarea' }]}
          onSubmit={async (v) => { const body: any = { action: v.action, note: v.note, outcome: v.outcome }; if (v.action === 'assign') body.assignee_id = (await api<any>('/auth/me')).data.id
            if (await run(() => api(`/admin/reports/${sel.id}/act`, { method: 'POST', body }), 'Registrado.') !== null) { setSel(null); reload() } }} /></Modal>}
    </Page>
  )
}

export function AdminExercisesPage() {
  const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/exercises?page=${page}`); const { busy, msg, run } = useAction()
  return (
    <Page title="Ejercicios (biblioteca general)"><Flash msg={msg} />
      <Card title="Agregar ejercicio a la biblioteca general"><SchemaForm busy={busy} submitLabel="Crear" fields={[{ name: 'category', label: 'Categoría', type: 'select', required: true, options: opts([['pecho', 'Pecho'], ['espalda', 'Espalda'], ['hombros', 'Hombros'], ['biceps', 'Bíceps'], ['triceps', 'Tríceps'], ['piernas', 'Piernas'], ['gluteos', 'Glúteos'], ['abdomen', 'Abdomen'], ['cardio', 'Cardio'], ['movilidad', 'Movilidad'], ['funcional', 'Funcional']]) },
        { name: 'name', label: 'Nombre', required: true }, { name: 'description', label: 'Descripción', type: 'textarea' }, { name: 'instructions', label: 'Instrucciones', type: 'textarea' }, { name: 'technique', label: 'Técnica', type: 'textarea' }, { name: 'common_mistakes', label: 'Errores frecuentes', type: 'textarea' }, { name: 'safety_notes', label: 'Seguridad', type: 'textarea' }]}
        onSubmit={async (v) => { if (await run(() => api('/admin/exercises', { method: 'POST', body: v }), 'Ejercicio creado.') !== null) reload() }} /></Card>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'name', label: 'Ejercicio' }, { key: 'category_name', label: 'Categoría' }, { key: 'owner_coach_id', label: 'Origen', render: (r: any) => (r.owner_coach_id ? `Coach #${r.owner_coach_id}` : 'General') }, { key: 'a', label: '', render: (r: any) => <Confirm label="Archivar" text="¿Archivar ejercicio?" onYes={() => void run(async () => { await api(`/admin/exercises/${r.id}`, { method: 'DELETE' }); reload() })} /> }]} /><Pager meta={data} onPage={setPage} /></Loading></Page>
  )
}

export function AdminVideosPage() {
  const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/admin/videos?page=${page}`); const { msg, run } = useAction()
  return <Page title="Videos"><Flash msg={msg} /><Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'title', label: 'Título' }, { key: 'first_name', label: 'Subido por', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'visibility', label: 'Visibilidad' }, { key: 'size_bytes', label: 'MB', render: (r: any) => (r.size_bytes / 1048576).toFixed(1) },
    { key: 'a', label: '', render: (r: any) => <Confirm label="Retirar" text="¿Retirar este video?" onYes={() => void run(async () => { await api(`/admin/videos/${r.id}`, { method: 'DELETE' }); reload() })} /> }]} /><Pager meta={data} onPage={setPage} /></Loading></Page>
}

export function AuditPage() {
  const [page, setPage] = useState(1); const [action, setAction] = useState(''); const { data, loading, error } = useFetch<any>(`/admin/audit?page=${page}&action=${encodeURIComponent(action)}`)
  return <Page title="Auditoría"><div className="field" style={{ maxWidth: 280 }}><label>Filtrar por acción (prefijo)<input value={action} onChange={(e) => { setAction(e.target.value); setPage(1) }} placeholder="payment., certification., user." /></label></div>
    <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'actor', label: 'Actor', render: (r: any) => r.actor ?? 'Sistema' }, { key: 'action', label: 'Acción' }, { key: 'entity_type', label: 'Entidad', render: (r: any) => (r.entity_type ? `${r.entity_type} #${r.entity_id}` : '—') }, { key: 'ip_address', label: 'IP' }]} /><Pager meta={data} onPage={setPage} /></Loading></Page>
}

export function AdminSettingsPage() {
  const st = useFetch<any>('/admin/settings'); const bk = useFetch<any>('/admin/backups'); const pp = useFetch<any>('/admin/platform-plans'); const { busy, msg, run } = useAction(); const hold = st.data?.data?.find((s: any) => s.key === 'payout_hold_days')
  return (
    <Page title="Configuración"><Flash msg={msg} />
      <Card title="Retención de saldo de coaches (días)"><SchemaForm busy={busy} submitLabel="Guardar" initial={{ value: hold ? JSON.parse(hold.value) : 7 }} fields={[{ name: 'value', label: 'Días (0-60)', type: 'number', required: true }]} onSubmit={async (v) => { if (await run(() => api('/admin/settings', { method: 'PUT', body: { key: 'payout_hold_days', value: Number(v.value) } }), 'Guardado.') !== null) st.reload() }} /></Card>
      <Card title="Planes de FITNESS PRO para coaches"><p className="muted">Precios en 0 hasta que los configures. Los límites se aplican al contratar (capacidad de alumnos).</p>
        <DataTable rows={pp.data?.data ?? []} cols={[{ key: 'name', label: 'Plan' }, { key: 'price_cents', label: 'Precio', render: (r: any) => money(r.price_cents) }, { key: 'max_students', label: 'Máx. alumnos', render: (r: any) => r.max_students ?? 'Sin límite' }, { key: 'storage_mb', label: 'Almacenamiento (MB)' },
          { key: 'a', label: '', render: (r: any) => <Button variant="ghost" onClick={async () => { const p = window.prompt('Nuevo precio mensual en MXN:', String(r.price_cents / 100)); const m = window.prompt('Máximo de alumnos (vacío = sin límite):', r.max_students ?? ''); if (p !== null) await run(async () => { await api(`/admin/platform-plans/${r.id}`, { method: 'PUT', body: { price_cents: Math.round(Number(p) * 100), max_students: m ? Number(m) : null } }); pp.reload() }, 'Plan actualizado.') }}>Editar</Button> }]} /></Card>
      <Card title="Respaldos de base de datos"><Button loading={busy} onClick={async () => { if (await run(() => api('/admin/backups', { method: 'POST' }), 'Respaldo ejecutado.') !== null) bk.reload() }}>Ejecutar respaldo ahora</Button>
        <DataTable rows={bk.data?.data ?? []} empty="Aún no hay respaldos." cols={[{ key: 'started_at', label: 'Inicio', render: (r: any) => fdate(r.started_at) }, { key: 'kind', label: 'Tipo' }, { key: 'status', label: 'Estado' }, { key: 'size_bytes', label: 'Tamaño', render: (r: any) => (r.size_bytes ? `${(r.size_bytes / 1024).toFixed(0)} KB` : '—') }, { key: 'error', label: 'Error' }]} /></Card>
    </Page>
  )
}
