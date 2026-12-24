import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState } from '../../components/ui/Card'
import { Confirm, DataTable, Flash, Loading, Modal, Page, Pager, SchemaForm, Stat } from '../../components/ui/Kit'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ExerciseCard } from '../../components/ui/HowTo'
import { levelLabel } from '../../config/levels'
import { api, fdate, money } from '../../lib/api'
import { useAction, useFetch } from '../../lib/hooks'
import { useAuth } from '../../stores/auth'

export function StudentHome() {
  const u = useAuth((s) => s.user)!; const nav = useNavigate()
  // Si el alumno llegó escaneando el QR de un coach, lo llevamos a su perfil para que contrate un plan.
  useEffect(() => { const ref = localStorage.getItem('fp-ref-coach'); if (ref) { localStorage.removeItem('fp-ref-coach'); nav(`/alumno/coach/${ref}`, { replace: true }) } }, [nav])
  const stats = useFetch<any>('/student/stats'); const mem = useFetch<any>('/memberships'); const appts = useFetch<any>(`/appointments?from=${new Date().toISOString()}`); const notes = useFetch<any>('/notifications')
  const s = stats.data?.data; const active = mem.data?.data?.filter((m: any) => m.status === 'active') ?? []
  const next = appts.data?.data?.find((a: any) => a.status === 'scheduled')
  return (
    <Page title={`Hola, ${u.name.split(' ')[0]}`}>
      <Loading loading={stats.loading} error={stats.error}>{s && <div className="stats">
        <Stat label="Entrenamientos" value={s.total_workouts} /><Stat label="Semanas seguidas" value={s.weekly_streak} /><Stat label="Rango" value={s.rank} /><Stat label="Rutinas pendientes" value={s.pending_routines} /></div>}</Loading>
      <div className="grid">
        <Card title="Membresías activas">{active.length ? active.map((m: any) => <p key={m.id}><strong>{m.plan}</strong> con {m.first_name} {m.last_name}<br /><span className="muted">Vence {fdate(m.ends_at)}</span></p>) : <EmptyState>Sin membresías activas. <Link to="/alumno/explorar-coaches">Explorar coaches</Link></EmptyState>}</Card>
        <Card title="Próxima sesión">{next ? <p>{fdate(next.starts_at)} con {next.first_name} ({next.modality})</p> : <EmptyState>Sin sesiones agendadas.</EmptyState>}</Card>
        <Card title="Notificaciones">{notes.data?.data?.length ? notes.data.data.slice(0, 4).map((n: any) => <p key={n.id}><strong>{n.title}</strong><br /><span className="muted">{n.body}</span></p>) : <EmptyState>Sin novedades.</EmptyState>}</Card>
      </div>
    </Page>
  )
}

export function ExplorePage() {
  const [f, setF] = useState<Record<string, string>>({ sort: 'rating' }); const [page, setPage] = useState(1); const specs = useFetch<any>('/specializations')
  const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), page: String(page) }).toString()
  const { data, loading, error } = useFetch<any>(`/marketplace/coaches?${qs}`)
  const set = (k: string) => (e: any) => { setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target.checked ? '1' : '') : e.target.value }); setPage(1) }
  return (
    <Page title="Explorar coaches">
      <div className="filters">
        <div className="field"><label>Nombre<input value={f.q ?? ''} onChange={set('q')} /></label></div>
        <div className="field"><label>Especialidad<select value={f.specialization ?? ''} onChange={set('specialization')}><option value="">Todas</option>{specs.data?.data?.map((s: any) => <option key={s.id} value={s.slug}>{s.name}</option>)}</select></label></div>
        <div className="field"><label>Modalidad<select value={f.modality ?? ''} onChange={set('modality')}><option value="">Cualquiera</option><option value="virtual">Virtual</option><option value="presencial">Presencial</option></select></label></div>
        <div className="field"><label>Precio máx. (MXN)<input type="number" value={f.max_price ?? ''} onChange={set('max_price')} /></label></div>
        <div className="field"><label>Calificación mín.<select value={f.rating ?? ''} onChange={set('rating')}><option value="">Todas</option>{[3, 4, 4.5].map((r) => <option key={r} value={r}>{r}+</option>)}</select></label></div>
        <div className="field"><label>Idioma<input value={f.language ?? ''} onChange={set('language')} placeholder="Español" /></label></div>
        <div className="field"><label>Ciudad<input value={f.city ?? ''} onChange={set('city')} /></label></div>
        <div className="field"><label>Ordenar<select value={f.sort} onChange={set('sort')}><option value="rating">Mejor calificados</option><option value="price_asc">Precio ↑</option><option value="price_desc">Precio ↓</option><option value="newest">Más recientes</option></select></label></div>
        <div className="field"><label className="check"><input type="checkbox" checked={!!f.certified} onChange={set('certified')} /> Con certificaciones verificadas</label></div>
        <div className="field"><label className="check"><input type="checkbox" checked={!!f.available} onChange={set('available')} /> Con disponibilidad</label></div>
      </div>
      <Loading loading={loading} error={error}>
        {data?.data?.length ? <div className="coach-grid">{data.data.map((c: any) => (
          <Card key={c.id}><div className="coach-card"><h3>{c.first_name} {c.last_name}</h3><p className="muted">{c.headline}</p>
            <div className="chips">{c.badges.map((b: any) => <span key={b.slug} className="chip chip-badge">{b.name}</span>)}</div>
            <div className="chips">{c.specializations.map((s: any) => <span key={s.slug} className="chip">{s.name}</span>)}</div>
            <p>★ {Number(c.rating_avg).toFixed(1)} ({c.rating_count}) · {c.min_price_cents ? `Desde ${money(c.min_price_cents)}` : 'Sin planes'}</p>
            <Link className="btn btn-primary" to={`/alumno/coach/${c.slug}`}>Ver perfil</Link></div></Card>))}</div> : <EmptyState>No hay coaches con esos filtros. Prueba otros criterios.</EmptyState>}
        <Pager meta={data} onPage={setPage} />
      </Loading>
    </Page>
  )
}

export function CoachProfilePage() {
  const { slug } = useParams(); const { data, loading, error } = useFetch<any>(`/marketplace/coaches/${slug}`); const { busy, msg, run } = useAction(); const [coupon, setCoupon] = useState('')
  const d = data?.data
  const buy = async (planId: number) => {
    const r = await run(() => api<any>('/checkout', { method: 'POST', body: { plan_id: planId, coupon: coupon || undefined }, headers: { 'Idempotency-Key': crypto.randomUUID() } }))
    if (r?.data?.checkout_url) window.location.href = r.data.checkout_url
    else if (r?.data?.status === 'trial_active') await run(async () => 0, 'Prueba gratuita activada.')
  }
  const period = (p: any) => (p.period === 'monthly' ? 'mes' : p.period === 'quarterly' ? 'trimestre' : p.period === 'annual' ? 'año' : `${p.duration_days} días`)
  return (
    <Page title="Perfil del coach">
      <Loading loading={loading} error={error}>{d && <>
        <Card><h2>{d.coach.first_name} {d.coach.last_name}</h2><p className="muted">{d.coach.headline}</p>
          <div className="chips">{d.verified.badges.map((b: any) => <span key={b.slug} className="chip chip-badge" title={b.description}>✔ {b.name}</span>)}</div>
          <p>★ {Number(d.coach.rating_avg).toFixed(1)} ({d.coach.rating_count} reseñas) · {d.active_students} alumnos activos · Rango {d.coach.rank}</p></Card>
        <div className="grid">
          <Card title="Credenciales verificadas por FITNESS PRO">{d.verified.certifications.length ? d.verified.certifications.map((c: any, i: number) => <p key={i}><StatusBadge status="approved" /> <strong>{c.name}</strong><br /><span className="muted">{c.issuer} · expedido {c.issued_on}{c.expires_on ? ` · vence ${c.expires_on}` : ''}</span></p>) : <EmptyState>Sin certificaciones verificadas.</EmptyState>}</Card>
          <Card title="Información declarada por el coach"><p className="muted">No verificada por la plataforma.</p><p>{d.declared.bio}</p>{d.declared.experience_years != null && <p>Experiencia declarada: {d.declared.experience_years} años</p>}
            {d.declared.experiences.map((x: any, i: number) => <p key={i}><strong>{x.title}</strong> {x.institution && `· ${x.institution}`}</p>)}</Card>
        </div>
        <h2>Planes</h2><Flash msg={msg} />
        <div className="field" style={{ maxWidth: 260 }}><label>Cupón (opcional)<input value={coupon} onChange={(e) => setCoupon(e.target.value)} /></label></div>
        <div className="coach-grid">{d.plans.map((p: any) => <Card key={p.id}><h3>{p.name}</h3><p><strong>{money(p.price_cents)}</strong> / {period(p)}</p><p className="muted">{p.description}</p>
          <ul>{(p.benefits ?? []).map((b: string) => <li key={b}>{b}</li>)}{p.session_count ? <li>{p.session_count} sesiones</li> : null}</ul><Button loading={busy} onClick={() => buy(p.id)}>Contratar</Button></Card>)}{!d.plans.length && <EmptyState>Este coach aún no publica planes.</EmptyState>}</div>
        <h2 style={{ marginTop: '1.25rem' }}>Reseñas verificadas</h2>
        {d.reviews.length ? d.reviews.map((r: any, i: number) => <Card key={i}><strong>{'★'.repeat(r.rating)}</strong> {r.first_name} · {r.plan} · {fdate(r.created_at)}<p>{r.comment}</p>{r.coach_reply && <p className="muted">Respuesta del coach: {r.coach_reply}</p>}</Card>) : <EmptyState>Aún no hay reseñas.</EmptyState>}
      </>}</Loading>
    </Page>
  )
}

export function MyCoachesPage() {
  const { data, loading, error, reload } = useFetch<any>('/student/coaches'); const me = useAuth((s) => s.user)!; const { msg, run } = useAction(); const nav = useNavigate()
  return (
    <Page title="Mis coaches"><Flash msg={msg} />
      <Loading loading={loading} error={error}>{data?.data?.length ? data.data.map((c: any) => (
        <Card key={c.id}><h3>{c.first_name} {c.last_name} <span className="badge badge-neutral">{c.status}</span></h3>
          <p className="muted">Tú decides qué comparte este coach contigo:</p>
          <div className="row">{([['can_view_progress', 'Ver mi progreso'], ['can_view_routines', 'Asignarme rutinas'], ['can_message', 'Mensajes']] as const).map(([k, l]) => <label key={k} className="check"><input type="checkbox" checked={!!c[k]} onChange={(e) => void run(async () => { await api(`/student/coach-permissions/${me.id}`, { method: 'PUT', body: { coach_id: c.id, [k]: e.target.checked } }); reload() })} /> {l}</label>)}</div>
          <div className="row"><Link className="btn btn-ghost" to={`/alumno/coach/${c.slug}`}>Ver perfil</Link><Button variant="ghost" onClick={async () => { await api('/conversations', { method: 'POST', body: { user_id: c.id } }); nav('/alumno/mensajes') }}>Enviar mensaje</Button></div></Card>)) : <EmptyState>Aún no tienes coaches. <Link to="/alumno/explorar-coaches">Explorar coaches</Link></EmptyState>}</Loading>
    </Page>
  )
}

export function MyRoutinesPage() {
  const { data, loading, error } = useFetch<any>('/student/workout-plans'); const [log, setLog] = useState<any>(null); const [ver, setVer] = useState<number | null>(null); const logs = useFetch<any>('/student/workout-logs')
  return (
    <Page title="Mis rutinas">
      <Loading loading={loading} error={error}>{data?.data?.length ? data.data.map((p: any) => (
        <Card key={p.id} title={`${p.name} · ${p.coach_name} · ${levelLabel(p.level)}`}>{p.objective && <p className="muted">Objetivo: {p.objective}</p>}
          {!p.access && <div className="alert alert-error">Tu membresía con este coach no está vigente. <Link to="/alumno/membresias">Renovar</Link> (tu historial se conserva).</div>}
          {p.routines.map((r: any) => <Card key={r.id} title={`${r.name} (v${r.current_version})`}>
            <div className="ex-list">{r.exercises.map((e: any, i: number) => <ExerciseCard key={e.id} e={e} index={i} />)}</div>
            <div className="row"><Button onClick={() => setLog(r)}>Registrar entrenamiento</Button><Button variant="ghost" onClick={() => setVer(r.id)}>Ver cambios de mi coach</Button></div></Card>)}</Card>)) : <EmptyState>Tu coach aún no te asigna rutinas.</EmptyState>}</Loading>
      <h2 style={{ marginTop: '1.25rem' }}>Historial</h2>
      <DataTable rows={logs.data?.data ?? []} cols={[{ key: 'performed_on', label: 'Fecha' }, { key: 'routine', label: 'Rutina' }, { key: 'routine_version', label: 'Versión' }, { key: 'perceived_effort', label: 'Esfuerzo (1-10)' }, { key: 'comment', label: 'Comentario' }]} />
      {log && <LogModal routine={log} onClose={() => { setLog(null); logs.reload() }} />}
      {ver && <VersionsModal id={ver} onClose={() => setVer(null)} />}
    </Page>
  )
}

function LogModal({ routine, onClose }: { routine: any; onClose: () => void }) {
  const [sets, setSets] = useState<Record<string, any>>({}); const [effort, setEffort] = useState(''); const [comment, setComment] = useState(''); const { busy, msg, run } = useAction()
  const rows = routine.exercises.flatMap((e: any) => Array.from({ length: e.sets }, (_, i) => ({ e, n: i + 1, k: `${e.exercise_id}-${i + 1}` })))
  const upd = (k: string, f: string, v: any) => setSets((p) => ({ ...p, [k]: { ...p[k], [f]: v } }))
  return (
    <Modal title={`Registrar: ${routine.name}`} onClose={onClose}><Flash msg={msg} />
      <div className="table-wrap"><table className="table"><thead><tr><th>Ejercicio</th><th>Serie</th><th>Reps</th><th>Carga (kg)</th><th>Hecha</th></tr></thead><tbody>{rows.map(({ e, n, k }: any) => <tr key={k}><td>{e.name}</td><td>{n}</td>
        <td><input type="number" min={0} aria-label={`Reps ${e.name} ${n}`} value={sets[k]?.reps ?? ''} onChange={(ev) => upd(k, 'reps', ev.target.value)} style={{ width: 70 }} /></td>
        <td><input type="number" min={0} step="0.5" aria-label={`Carga ${e.name} ${n}`} value={sets[k]?.load ?? ''} onChange={(ev) => upd(k, 'load', ev.target.value)} style={{ width: 80 }} /></td>
        <td><input type="checkbox" aria-label={`Completada ${e.name} ${n}`} checked={sets[k]?.done ?? true} onChange={(ev) => upd(k, 'done', ev.target.checked)} /></td></tr>)}</tbody></table></div>
      <div className="field"><label>Esfuerzo percibido (1-10)<input type="number" min={1} max={10} value={effort} onChange={(e) => setEffort(e.target.value)} /></label></div>
      <div className="field"><label>Comentarios<textarea value={comment} onChange={(e) => setComment(e.target.value)} /></label></div>
      <Button loading={busy} onClick={async () => {
        const body = { routine_id: routine.id, perceived_effort: effort ? Number(effort) : undefined, comment: comment || undefined,
          sets: rows.map(({ e, n, k }: any) => ({ exercise_id: e.exercise_id, set_number: n, reps_done: sets[k]?.reps ? Number(sets[k].reps) : undefined, load_kg: sets[k]?.load ? Number(sets[k].load) : undefined, completed: sets[k]?.done ?? true })) }
        const r = await run(() => api<any>('/student/workout-logs', { method: 'POST', body }), '¡Entrenamiento registrado!'); if (r) setTimeout(onClose, 900) }}>Guardar entrenamiento</Button>
    </Modal>
  )
}

function VersionsModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, loading, error } = useFetch<any>(`/routines/${id}/versions`)
  return <Modal title="Historial de cambios" onClose={onClose}><Loading loading={loading} error={error}>{data?.data?.map((v: any) => <Card key={v.version} title={`Versión ${v.version} · ${fdate(v.created_at)}`}>{v.change_note && <p>Nota del coach: {v.change_note}</p>}<ul>{(typeof v.snapshot === 'string' ? JSON.parse(v.snapshot) : v.snapshot).exercises.map((e: any, i: number) => <li key={i}>{e.name}: {e.sets}×{e.reps}</li>)}</ul></Card>)}</Loading></Modal>
}

export function CalendarPage() {
  const { data, loading, error, reload } = useFetch<any>('/appointments'); const coaches = useFetch<any>('/student/coaches'); const { busy, msg, run } = useAction(); const [book, setBook] = useState(false)
  const [coach, setCoach] = useState(''); const [date, setDate] = useState(''); const [resch, setResch] = useState<any>(null)
  const coachId = resch ? String(resch.coach_id) : coach
  const slots = useFetch<any>(coachId && date ? `/coaches/${coachId}/slots?date=${date}` : null, [coachId, date])
  const close = () => { setBook(false); setResch(null) }
  return (
    <Page title="Calendario" actions={<Button onClick={() => setBook(true)}>Agendar sesión</Button>}><Flash msg={msg} />
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="No tienes sesiones." cols={[{ key: 'starts_at', label: 'Inicio', render: (r: any) => fdate(r.starts_at) }, { key: 'first_name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'modality', label: 'Modalidad' },
        { key: 'meeting_url', label: 'Enlace', render: (r: any) => r.meeting_url ? <a href={r.meeting_url} target="_blank" rel="noopener noreferrer">Unirse</a> : r.location || '—' }, { key: 'status', label: 'Estado' },
        { key: 'a', label: '', render: (r: any) => r.status === 'scheduled' && <div className="row"><Button variant="ghost" onClick={() => setResch(r)}>Reprogramar</Button><Confirm label="Cancelar" text="¿Cancelar esta sesión?" onYes={() => void run(async () => { await api(`/appointments/${r.id}/cancel`, { method: 'POST' }); reload() }, 'Sesión cancelada.')} /></div> }]} /></Loading>
      {(book || resch) && <Modal title={resch ? 'Reprogramar sesión' : 'Agendar sesión'} onClose={close}>
        {!resch && <div className="field"><label>Coach<select value={coach} onChange={(e) => setCoach(e.target.value)}><option value="">Selecciona…</option>{coaches.data?.data?.map((c: any) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}</select></label></div>}
        <div className="field"><label>Fecha<input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} /></label></div>
        <Loading loading={slots.loading} error={slots.error}>{slots.data?.data?.length ? <div className="row">{slots.data.data.map((s: any) => <Button key={s.starts_at} variant="ghost" loading={busy} onClick={async () => {
          const r = await run(() => resch ? api(`/appointments/${resch.id}/reschedule`, { method: 'POST', body: { starts_at: s.starts_at } }) : api('/appointments', { method: 'POST', body: { coach_id: Number(coach), starts_at: s.starts_at, modality: s.modality } }), 'Sesión agendada.'); if (r) { close(); reload() } }}>
          {new Date(s.starts_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} · {s.modality}</Button>)}</div> : coachId && date ? <EmptyState>Sin horarios disponibles ese día.</EmptyState> : null}</Loading>
        <Flash msg={msg} /></Modal>}
    </Page>
  )
}

export function ProgressPage() {
  const { data, loading, error } = useFetch<any>('/student/stats'); const s = data?.data; const max = Math.max(1, ...(s?.weekly?.map((d: any) => d.workouts) ?? [1]))
  return (
    <Page title="Mi progreso"><Loading loading={loading} error={error}>{s && <>
      <div className="stats"><Stat label="Entrenamientos totales" value={s.total_workouts} /><Stat label="Semanas de constancia" value={s.weekly_streak} /><Stat label="Rango" value={`${s.rank} (${s.rank_points} pts)`} /><Stat label="Rutinas pendientes esta semana" value={s.pending_routines} /></div>
      <Card title="Actividad semanal"><div className="bars" role="img" aria-label="Entrenamientos por día">{s.weekly.map((d: any) => <div key={d.day}><i style={{ height: `${(d.workouts / max) * 100}%` }} />{new Date(d.day + 'T12:00').toLocaleDateString('es-MX', { weekday: 'short' })} {d.workouts}</div>)}</div></Card>
      <Card title="Volumen por semana (carga × repeticiones)">{s.volume_by_week.length ? <DataTable rows={s.volume_by_week.map((v: any, i: number) => ({ id: i, ...v }))} cols={[{ key: 'w', label: 'Semana' }, { key: 'volume', label: 'Volumen (kg)' }]} /> : <EmptyState>Registra entrenamientos con carga para ver tu evolución.</EmptyState>}</Card>
      <Card title="Logros">{s.achievements.length ? <div className="chips">{s.achievements.map((a: any) => <span className="chip chip-badge" key={a.slug}>🏅 {a.name}</span>)}</div> : <EmptyState>Aún no tienes logros.</EmptyState>}</Card></>}</Loading></Page>
  )
}

export function MembershipsPage() {
  const { data, loading, error, reload } = useFetch<any>('/memberships'); const { busy, msg, run } = useAction(); const [rev, setRev] = useState<any>(null)
  const labels: Record<string, string> = { active: 'Activa', cancelled: 'Cancelada (vigente hasta vencer)', expired: 'Vencida', refunded: 'Reembolsada' }
  return (
    <Page title="Mis membresías"><Flash msg={msg} />
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Aún no tienes membresías." cols={[{ key: 'plan', label: 'Plan' }, { key: 'first_name', label: 'Coach', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'price_cents_snapshot', label: 'Precio', render: (r: any) => money(r.price_cents_snapshot) },
        { key: 'starts_at', label: 'Inicio', render: (r: any) => fdate(r.starts_at) }, { key: 'ends_at', label: 'Vence', render: (r: any) => fdate(r.ends_at) },
        { key: 'status', label: 'Estado', render: (r: any) => <span className={`badge ${r.status === 'active' ? 'badge-ok' : r.status === 'cancelled' ? 'badge-wait' : 'badge-neutral'}`}>{labels[r.status] ?? r.status}</span> },
        { key: 'a', label: 'Opciones', render: (r: any) => <div className="row"><Link className="btn btn-ghost" to={`/alumno/coach/${r.slug}`}>{r.status === 'active' ? 'Ver coach' : 'Renovar'}</Link>
          {r.status === 'active' && <Confirm label="Cancelar" text="Conservarás el acceso hasta el vencimiento. ¿Cancelar la renovación?" onYes={() => void run(async () => { await api(`/memberships/${r.id}/cancel`, { method: 'POST' }); reload() }, 'Cancelación confirmada.')} />}
          {r.status !== 'refunded' && <Button variant="ghost" onClick={() => setRev(r)}>Reseñar</Button>}</div> }]} /></Loading>
      {rev && <Modal title={`Reseñar a ${rev.first_name}`} onClose={() => setRev(null)}><Flash msg={msg} /><SchemaForm busy={busy} submitLabel="Publicar reseña" fields={[{ name: 'rating', label: 'Calificación (1-5)', type: 'number', required: true }, { name: 'comment', label: 'Comentario', type: 'textarea' }]}
        onSubmit={async (v) => { if (await run(() => api(`/memberships/${rev.id}/review`, { method: 'POST', body: v }), 'Reseña publicada.') !== null) setRev(null) }} /></Modal>}
    </Page>
  )
}

export function PaymentsPage() {
  const [page, setPage] = useState(1); const { data, loading, error } = useFetch<any>(`/payments?page=${page}`); const [rc, setRc] = useState<any>(null); const { run } = useAction()
  const ok = new URLSearchParams(window.location.search).get('ok')
  const labels: Record<string, string> = { approved: 'Aprobado', pending: 'Pendiente', rejected: 'Rechazado', refunded: 'Reembolsado', cancelled: 'Cancelado' }
  return (
    <Page title="Mis pagos">{ok && <div className="alert alert-ok">Si completaste el pago, se reflejará en unos segundos cuando el proveedor lo confirme. Tu membresía se activa solo con esa confirmación.</div>}
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Aún no tienes pagos." cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'plan', label: 'Plan' }, { key: 'amount_cents', label: 'Importe', render: (r: any) => money(r.amount_cents) },
        { key: 'status', label: 'Estado', render: (r: any) => <span className={`badge ${r.status === 'approved' ? 'badge-ok' : r.status === 'pending' ? 'badge-wait' : 'badge-bad'}`}>{labels[r.status] ?? r.status}</span> },
        { key: 'a', label: '', render: (r: any) => r.receipt_number ? <Button variant="ghost" onClick={async () => { const x = await run(() => api<any>(`/payments/${r.id}/receipt`)); if (x) setRc(x.data) }}>Comprobante</Button> : r.failure_reason }]} /><Pager meta={data} onPage={setPage} /></Loading>
      {rc && <Modal title="Comprobante" onClose={() => setRc(null)}><p><strong>{rc.receipt}</strong></p><p>Importe: {money(rc.amount_cents, rc.currency)}</p><p>Confirmado: {fdate(rc.confirmed_at)} · {rc.provider}</p><p className="muted">{rc.note}</p><Button onClick={() => window.print()}>Imprimir</Button></Modal>}
    </Page>
  )
}
