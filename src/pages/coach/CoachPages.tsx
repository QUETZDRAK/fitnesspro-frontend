import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState } from '../../components/ui/Card'
import { Confirm, DataTable, Flash, Loading, Modal, Page, Pager, SchemaForm, Stat } from '../../components/ui/Kit'
import { StatusBadge, type Status } from '../../components/ui/StatusBadge'
import { ApiError, api, download, fdate, money } from '../../lib/api'
import { useAction, useFetch } from '../../lib/hooks'
import { useAuth } from '../../stores/auth'
import { LibraryPage } from '../shared/SharedPages'
import { HowToButton } from '../../components/ui/HowTo'
import { LEVELS, levelLabel, levelOrder } from '../../config/levels'

const opts = (pairs: string[][]) => pairs.map(([value, label]) => ({ value, label }))
const toFormData = (v: Record<string, any>) => { const f = new FormData(); Object.entries(v).forEach(([k, x]) => { if (x !== undefined && x !== '' && x !== null) f.append(k, x === true ? '1' : x === false ? '0' : x) }); return f }

const pct = (bps: number) => `${(bps / 100).toLocaleString('es-MX', { maximumFractionDigits: 2 })} %`

// Estado de cobro del coach: mes de prueba, comisión vigente o aceptación pendiente.
function BillingBanner() {
  const b = useFetch<any>('/coach/billing'); const { busy, msg, run } = useAction(); const d = b.data?.data
  if (!d) return null
  return (
    <div className={`alert ${d.mode === 'pending_acceptance' ? 'alert-error' : ''}`} role="status" style={d.mode === 'pending_acceptance' ? undefined : { border: '1px solid var(--border)', background: 'var(--card)' }}>
      <Flash msg={msg} />
      {d.mode === 'trial' && <p style={{ margin: 0 }}><strong>Mes de prueba:</strong> te quedan {d.trial_days_left} días · alumnos activos {d.active_students} de {d.trial_student_limit}. Durante la prueba no se cobra comisión. Después, FITNESS PRO retiene {pct(d.standard_rate_bps)} de cada pago.</p>}
      {d.mode === 'charging' && <p style={{ margin: 0 }}><strong>Comisión vigente:</strong> FITNESS PRO retiene {pct(d.standard_rate_bps)} de cada pago de tus alumnos y te deposita el resto.</p>}
      {d.mode === 'exempt' && <p style={{ margin: 0 }}><strong>Cuenta sin comisión:</strong> FITNESS PRO autorizó que no se te cobre porcentaje.</p>}
      {d.mode === 'pending_acceptance' && <><p style={{ margin: '0 0 .5rem' }}><strong>Tu mes de prueba terminó.</strong> Para seguir recibiendo alumnos nuevos, acepta que FITNESS PRO retenga {pct(d.standard_rate_bps)} de cada pago.</p>
        <Button loading={busy} onClick={() => void run(async () => { await api('/coach/billing/accept', { method: 'POST', body: {} }); b.reload() }, 'Comisión aceptada.')}>Acepto la comisión</Button></>}
    </div>
  )
}

export function CoachHome() {
  const u = useAuth((s) => s.user)!; const st = useFetch<any>('/coach/stats'); const prof = useFetch<any>('/coach/profile'); const sg = useFetch<any>('/coach/assistant/suggestions'); const s = st.data?.data; const p = prof.data?.data?.profile
  return (
    <Page title={`Hola, ${u.name.split(' ')[0]}`}>
      {p && p.application_status !== 'approved' && <div className="alert alert-error">Tu perfil aún no es público (estado: <strong>{p.application_status}</strong>). Completa tu perfil, sube certificaciones y envía tu solicitud.</div>}
      <BillingBanner />
      <Loading loading={st.loading} error={st.error}>{s?.active_students !== undefined && <div className="stats">
        <Stat label="Alumnos activos" value={s.active_students} /><Stat label="Alumnos nuevos (30 d)" value={s.new_students_30d} /><Stat label="Rutinas asignadas" value={s.routines_assigned} /><Stat label="Entrenamientos (7 d)" value={s.workouts_logged_7d} />
        <Stat label="Membresías activas" value={s.memberships_active} /><Stat label="Por vencer (7 d)" value={s.memberships_expiring_7d} /><Stat label="Sesiones próximas" value={s.upcoming} /><Stat label="Valoración" value={`${Number(s.rating_avg ?? 0).toFixed(1)} (${s.rating_count ?? 0})`} /></div>}</Loading>
      <div className="grid"><Card title="Rango">{s?.rank ? <p><strong>{s.rank.rank}</strong> · {s.rank.score} pts</p> : null}<p className="muted">El rango no sustituye tus certificaciones.</p></Card>
        <Card title="Sugerencias pendientes">{sg.data?.data?.filter((x: any) => x.status === 'proposed').length ? <p>{sg.data.data.filter((x: any) => x.status === 'proposed').length} por revisar en Asistente.</p> : <EmptyState>Nada pendiente.</EmptyState>}</Card></div>
    </Page>
  )
}

export function OwnProfilePage() {
  const { data, loading, error, reload } = useFetch<any>('/coach/profile'); const specs = useFetch<any>('/specializations'); const { busy, msg, run } = useAction(); const [errs, setErrs] = useState<Record<string, string[]>>({})
  const p = data?.data?.profile; const sel: number[] = data?.data?.specializations ?? []
  return (
    <Page title="Perfil profesional"><Flash msg={msg} />
      <Loading loading={loading} error={error}>{p && <>
        <Card><p>Estado de tu solicitud: <strong>{p.application_status}</strong> {p.is_public && <span className="badge badge-ok">Perfil público</span>}</p>
          <div className="chips">{data.data.badges.map((b: any) => <span key={b.slug} className="chip chip-badge">✔ {b.name}</span>)}</div>
          {['draft', 'rejected'].includes(p.application_status) && <Button loading={busy} onClick={async () => { if (await run(() => api('/coach/application/submit', { method: 'POST' }), 'Solicitud enviada a revisión.') !== null) reload() }}>Enviar solicitud de verificación</Button>}</Card>
        <Card title="Datos del perfil (información declarada por ti)"><SchemaForm busy={busy} submitLabel="Guardar perfil" fieldErrors={errs}
          initial={{ headline: p.headline ?? '', bio: p.bio ?? '', declared_experience_years: p.declared_experience_years ?? '', city: p.city ?? '', region: p.region ?? '', languages: (p.languages ?? []).join?.(', ') ?? '', modalities: (p.modalities ?? []).join?.(',') ?? '', specs: sel.map(String).join(',') }}
          fields={[{ name: 'headline', label: 'Titular' }, { name: 'bio', label: 'Biografía (mín. 30 caracteres)', type: 'textarea' }, { name: 'declared_experience_years', label: 'Años de experiencia', type: 'number' }, { name: 'city', label: 'Ciudad' }, { name: 'region', label: 'Estado/Región' },
            { name: 'languages', label: 'Idiomas (separados por coma)' }, { name: 'modalities', label: 'Modalidades: presencial, virtual (separadas por coma)' }, { name: 'specs', label: `Especialidades (ids separados por coma). Disponibles: ${(specs.data?.data ?? []).map((s: any) => `${s.id}=${s.name}`).join(' · ')}` }]}
          onSubmit={async (v) => { try { await api('/coach/profile', { method: 'PUT', body: { headline: v.headline, bio: v.bio, declared_experience_years: v.declared_experience_years === '' ? null : Number(v.declared_experience_years), city: v.city, region: v.region,
              languages: String(v.languages).split(',').map((x) => x.trim()).filter(Boolean), modalities: String(v.modalities).split(',').map((x) => x.trim()).filter(Boolean), specializations: String(v.specs).split(',').map((x) => Number(x.trim())).filter(Boolean) } }); setErrs({}); await run(async () => 0, 'Perfil guardado.'); reload() }
            catch (e) { if (e instanceof ApiError) setErrs(e.fieldErrors); await run(() => Promise.reject(e)) } }} /></Card>
        <Card title="Experiencia y estudios (declarados)"><DataTable rows={data.data.experiences} cols={[{ key: 'kind', label: 'Tipo' }, { key: 'title', label: 'Título' }, { key: 'institution', label: 'Institución' }, { key: 'a', label: '', render: (r: any) => <Confirm label="Eliminar" text="¿Eliminar?" onYes={() => void run(async () => { await api(`/coach/experiences/${r.id}`, { method: 'DELETE' }); reload() })} /> }]} />
          <SchemaForm busy={busy} submitLabel="Agregar" fields={[{ name: 'kind', label: 'Tipo', type: 'select', required: true, options: opts([['work', 'Experiencia'], ['education', 'Estudios'], ['course', 'Curso']]) }, { name: 'title', label: 'Título', required: true }, { name: 'institution', label: 'Institución' }, { name: 'start_date', label: 'Inicio', type: 'date' }, { name: 'end_date', label: 'Fin', type: 'date' }]}
            onSubmit={async (v) => { if (await run(() => api('/coach/experiences', { method: 'POST', body: v }), 'Agregado.') !== null) reload() }} /></Card></>}</Loading>
    </Page>
  )
}

const CATS = [['entrenador_personal', 'Entrenador personal'], ['musculacion', 'Musculación'], ['funcional', 'Entrenamiento funcional'], ['fuerza', 'Entrenamiento de fuerza'], ['preparacion_deportiva', 'Preparación deportiva'], ['primeros_auxilios', 'Primeros auxilios'], ['rcp', 'RCP'], ['curso_especializado', 'Curso especializado'], ['diploma', 'Diploma'], ['estudios_profesionales', 'Estudios profesionales'], ['otro', 'Otro']]
export function CertificationsPage() {
  const { data, loading, error, reload } = useFetch<any>('/coach/certifications'); const { busy, msg, run } = useAction(); const [errs, setErrs] = useState<Record<string, string[]>>({}); const [re, setRe] = useState<any>(null)
  const fields = [{ name: 'name', label: 'Nombre del documento', required: true }, { name: 'category', label: 'Categoría', type: 'select' as const, required: true, options: opts(CATS) }, { name: 'issuer', label: 'Institución emisora', required: true }, { name: 'certificate_number', label: 'Número de certificado' },
    { name: 'issued_on', label: 'Fecha de expedición', type: 'date' as const, required: true }, { name: 'expires_on', label: 'Fecha de vencimiento', type: 'date' as const }, { name: 'file', label: 'Archivo (PDF, JPG o PNG, máx. 15 MB)', type: 'file' as const, required: true, accept: 'application/pdf,image/jpeg,image/png' }]
  const submit = (url: string, done: () => void) => async (v: Record<string, any>) => { try { await api(url, { method: 'POST', body: toFormData(v) }); setErrs({}); await run(async () => 0, 'Documento enviado a revisión.'); done() } catch (e) { if (e instanceof ApiError) setErrs(e.fieldErrors); await run(() => Promise.reject(e)) } }
  return (
    <Page title="Certificaciones"><Flash msg={msg} />
      <div className="alert alert-ok">Los documentos originales son privados. Los alumnos solo ven los datos de las certificaciones aprobadas.</div>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Aún no subes certificaciones." cols={[{ key: 'name', label: 'Documento' }, { key: 'issuer', label: 'Institución' }, { key: 'expires_on', label: 'Vence' }, { key: 'status', label: 'Estado', render: (r: any) => <StatusBadge status={r.status as Status} /> },
        { key: 'rejection_reason', label: 'Observaciones' }, { key: 'a', label: '', render: (r: any) => <div className="row"><Button variant="ghost" onClick={() => void download(`/certifications/${r.id}/file`, `certificado-${r.id}`)}>Ver archivo</Button>
          {['rejected', 'needs_update', 'expired'].includes(r.status) && <Button variant="ghost" onClick={() => setRe(r)}>Actualizar</Button>}{['pending', 'rejected', 'needs_update', 'expired'].includes(r.status) && <Confirm label="Eliminar" text="¿Eliminar documento?" onYes={() => void run(async () => { await api(`/coach/certifications/${r.id}`, { method: 'DELETE' }); reload() })} />}</div> }]} /></Loading>
      <Card title="Subir certificado"><SchemaForm busy={busy} submitLabel="Enviar a revisión" fields={fields} fieldErrors={errs} onSubmit={submit('/coach/certifications', reload)} /></Card>
      {re && <Modal title={`Actualizar: ${re.name}`} onClose={() => setRe(null)}><SchemaForm busy={busy} submitLabel="Reenviar" fields={fields} fieldErrors={errs} initial={{ name: re.name, category: re.category, issuer: re.issuer, issued_on: re.issued_on, expires_on: re.expires_on ?? '' }} onSubmit={submit(`/coach/certifications/${re.id}/resubmit`, () => { setRe(null); reload() })} /></Modal>}
    </Page>
  )
}

export function StudentsPage() {
  const { data, loading, error } = useFetch<any>('/coach/students'); const [sel, setSel] = useState<number | null>(null); const [assign, setAssign] = useState<any>(null); const prog = useFetch<any>(sel ? `/coach/students/${sel}/progress` : null, [sel])
  return (
    <Page title="Mis alumnos"><Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Aún no tienes alumnos." cols={[{ key: 'first_name', label: 'Alumno', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'status', label: 'Relación' }, { key: 'membership_ends_at', label: 'Membresía vence', render: (r: any) => fdate(r.membership_ends_at) }, { key: 'last_workout', label: 'Último entrenamiento' },
      { key: 'a', label: '', render: (r: any) => <div className="row">{r.status === 'active' && r.can_view_routines !== false && <Button onClick={() => setAssign(r)}>Asignar rutina</Button>}{r.can_view_progress ? <Button variant="ghost" onClick={() => setSel(r.id)}>Ver progreso</Button> : <span className="muted">El alumno no comparte su progreso</span>}</div> }]} /></Loading>
      {assign && <AssignModal student={assign} onClose={() => setAssign(null)} />}
      {sel && <Modal title="Progreso del alumno" onClose={() => setSel(null)}><Loading loading={prog.loading} error={prog.error}>{prog.data?.data && <><div className="stats"><Stat label="Entrenamientos" value={prog.data.data.total_workouts} /><Stat label="Constancia (sem.)" value={prog.data.data.weekly_streak} /><Stat label="Rango" value={prog.data.data.rank} /><Stat label="Pendientes" value={prog.data.data.pending_routines} /></div><p>Objetivos: {prog.data.data.goals || '—'}</p>
        <DataTable rows={prog.data.data.weekly} cols={[{ key: 'day', label: 'Día' }, { key: 'workouts', label: 'Entrenamientos' }]} /></>}</Loading></Modal>}
    </Page>
  )
}

export function RoutinesPage() {
  const plans = useFetch<any>('/coach/workout-plans'); const students = useFetch<any>('/coach/students'); const { busy, msg, run } = useAction(); const [open, setOpen] = useState<number | null>(null); const [newPlan, setNewPlan] = useState(false); const [assignPlan, setAssignPlan] = useState<any>(null)
  return (
    <Page title="Crear rutinas" actions={<Button onClick={() => setNewPlan(true)}>Nuevo plan</Button>}><Flash msg={msg} />
      <Loading loading={plans.loading} error={plans.error}><DataTable rows={[...(plans.data?.data ?? [])].sort((a: any, b: any) => levelOrder(a.level) - levelOrder(b.level) || b.id - a.id)} empty="Crea tu primer plan (puede ser una plantilla sin alumno)." cols={[{ key: 'name', label: 'Plan' }, { key: 'level', label: 'Nivel', render: (r: any) => levelLabel(r.level) }, { key: 'student_name', label: 'Alumno', render: (r: any) => r.student_name ?? 'Plantilla' }, { key: 'status', label: 'Estado' },
        { key: 'a', label: '', render: (r: any) => <div className="row"><Button variant="ghost" onClick={() => setOpen(r.id)}>Abrir</Button>
          <Button variant="ghost" onClick={() => setAssignPlan(r)}>Asignar a alumno</Button>
          <Button variant="ghost" onClick={() => void run(async () => { await api(`/coach/workout-plans/${r.id}/duplicate`, { method: 'POST', body: {} }); plans.reload() }, 'Plantilla duplicada.')}>Duplicar</Button>
          <Confirm label="Eliminar" text="El historial del alumno se conserva. ¿Archivar plan?" onYes={() => void run(async () => { await api(`/coach/workout-plans/${r.id}`, { method: 'DELETE' }); plans.reload() })} /></div> }]} /></Loading>
      {newPlan && <Modal title="Nuevo plan" onClose={() => setNewPlan(false)}><SchemaForm busy={busy} submitLabel="Crear" fields={[{ name: 'name', label: 'Nombre', required: true }, { name: 'level', label: 'Nivel', type: 'select', options: LEVELS.map((l) => ({ value: l.value, label: l.label })) }, { name: 'objective', label: 'Objetivo', type: 'textarea' }, { name: 'student_id', label: 'Alumno (vacío = plantilla)', type: 'select', options: (students.data?.data ?? []).filter((s: any) => s.status === 'active').map((s: any) => ({ value: String(s.id), label: `${s.first_name} ${s.last_name}` })) }, { name: 'starts_on', label: 'Inicio', type: 'date' }, { name: 'ends_on', label: 'Fin', type: 'date' }]}
        onSubmit={async (v) => { if (await run(() => api('/coach/workout-plans', { method: 'POST', body: { ...v, level: v.level || undefined, student_id: v.student_id ? Number(v.student_id) : undefined } }), 'Plan creado.') !== null) { setNewPlan(false); plans.reload() } }} /></Modal>}
      {open && <PlanDetail id={open} onClose={() => setOpen(null)} />}
      {assignPlan && <AssignModal plan={assignPlan} onClose={() => { setAssignPlan(null); plans.reload() }} />}
    </Page>
  )
}

function PlanDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, loading, error, reload } = useFetch<any>(`/coach/workout-plans/${id}`); const [edit, setEdit] = useState<any>(null); const { run } = useAction()
  return (
    <Modal title={data?.data?.name ?? 'Plan'} onClose={onClose}><Loading loading={loading} error={error}>{data?.data && <>
      {data.data.routines.map((r: any) => <Card key={r.id} title={`${r.name} · v${r.current_version}${r.day_of_week ? ` · día ${r.day_of_week}` : ''}`}><ul>{r.exercises.map((e: any) => <li key={e.id}>{e.name}: {e.sets}×{e.reps} · descanso {e.rest_seconds ?? '—'} s <HowToButton exerciseId={e.exercise_id} name={e.name} videoId={e.video_id} /></li>)}</ul>
        <div className="row"><Button variant="ghost" onClick={() => setEdit(r)}>Editar (crea nueva versión)</Button><Confirm label="Eliminar" text="¿Eliminar rutina?" onYes={() => void run(async () => { await api(`/coach/routines/${r.id}`, { method: 'DELETE' }); reload() })} /></div></Card>)}
      <Button onClick={() => setEdit({ new: true })}>Agregar rutina</Button></>}</Loading>
      {edit && <RoutineEditor planId={id} routine={edit} onClose={() => { setEdit(null); reload() }} />}</Modal>
  )
}

function RoutineEditor({ planId, routine, onClose }: { planId: number; routine: any; onClose: () => void }) {
  const lib = useFetch<any>('/exercises?per_page=300'); const { busy, msg, run } = useAction()
  const [name, setName] = useState(routine.name ?? ''); const [day, setDay] = useState(routine.day_of_week ?? ''); const [note, setNote] = useState('')
  const [rows, setRows] = useState<any[]>(routine.exercises?.map((e: any) => ({ exercise_id: e.exercise_id, sets: e.sets, reps: e.reps, rest_seconds: e.rest_seconds ?? '', target_load: e.target_load ?? '', instructions: e.instructions ?? '' })) ?? [{ exercise_id: '', sets: 3, reps: '10', rest_seconds: 60 }])
  const upd = (i: number, k: string, v: any) => setRows((p) => p.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  return (
    <Modal title={routine.new ? 'Nueva rutina' : 'Editar rutina'} onClose={onClose}><Flash msg={msg} />
      <div className="field"><label>Nombre<input value={name} onChange={(e) => setName(e.target.value)} /></label></div>
      <div className="field"><label>Día de la semana (1=lunes … 7=domingo)<input type="number" min={1} max={7} value={day} onChange={(e) => setDay(e.target.value)} /></label></div>
      {rows.map((r, i) => <Card key={i}><div className="filters">
        <div className="field"><label>Ejercicio<select value={r.exercise_id} onChange={(e) => upd(i, 'exercise_id', Number(e.target.value))}><option value="">Selecciona…</option>{lib.data?.data?.map((x: any) => <option key={x.id} value={x.id}>{x.has_video ? '▶ ' : ''}{x.category_name} · {x.name}</option>)}</select></label></div>
        <div className="field"><label>Series<input type="number" value={r.sets} onChange={(e) => upd(i, 'sets', Number(e.target.value))} /></label></div>
        <div className="field"><label>Repeticiones<input value={r.reps} onChange={(e) => upd(i, 'reps', e.target.value)} /></label></div>
        <div className="field"><label>Descanso (s)<input type="number" value={r.rest_seconds} onChange={(e) => upd(i, 'rest_seconds', e.target.value === '' ? '' : Number(e.target.value))} /></label></div>
        <div className="field"><label>Carga objetivo<input value={r.target_load} onChange={(e) => upd(i, 'target_load', e.target.value)} /></label></div>
        <div className="field"><label>Instrucciones<input value={r.instructions} onChange={(e) => upd(i, 'instructions', e.target.value)} /></label></div></div>
        <Button variant="ghost" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Quitar ejercicio</Button></Card>)}
      <Button variant="ghost" onClick={() => setRows([...rows, { exercise_id: '', sets: 3, reps: '10', rest_seconds: 60 }])}>+ Ejercicio</Button>
      {!routine.new && <div className="field"><label>Nota del cambio (se envía al alumno)<input value={note} onChange={(e) => setNote(e.target.value)} /></label></div>}
      <Button loading={busy} onClick={async () => { const body = { name, day_of_week: day || null, change_note: note || undefined, exercises: rows.map((r) => ({ ...r, rest_seconds: r.rest_seconds === '' ? undefined : r.rest_seconds, target_load: r.target_load || undefined, instructions: r.instructions || undefined })) }
        const ok = await run(() => routine.new ? api(`/coach/workout-plans/${planId}/routines`, { method: 'POST', body }) : api(`/coach/routines/${routine.id}`, { method: 'PUT', body }), 'Guardado. El alumno fue notificado.'); if (ok !== null) setTimeout(onClose, 700) }}>Guardar</Button>
    </Modal>
  )
}

export function CoachLibraryPage() {
  const { busy, msg, run } = useAction(); const [key, setKey] = useState(0)
  return (
    <>
      <LibraryPage key={key} />
      <Card title="Agregar ejercicio propio"><Flash msg={msg} /><SchemaForm busy={busy} submitLabel="Crear ejercicio" fields={[{ name: 'category', label: 'Categoría', type: 'select', required: true, options: opts([['pecho', 'Pecho'], ['espalda', 'Espalda'], ['hombros', 'Hombros'], ['biceps', 'Bíceps'], ['triceps', 'Tríceps'], ['piernas', 'Piernas'], ['gluteos', 'Glúteos'], ['abdomen', 'Abdomen'], ['cardio', 'Cardio'], ['movilidad', 'Movilidad'], ['funcional', 'Funcional']]) },
        { name: 'name', label: 'Nombre', required: true }, { name: 'description', label: 'Descripción', type: 'textarea' }, { name: 'instructions', label: 'Instrucciones', type: 'textarea' }, { name: 'technique', label: 'Técnica', type: 'textarea' }, { name: 'common_mistakes', label: 'Errores frecuentes', type: 'textarea' }, { name: 'safety_notes', label: 'Recomendaciones de seguridad', type: 'textarea' }]}
        onSubmit={async (v) => { if (await run(() => api('/coach/exercises', { method: 'POST', body: v }), 'Ejercicio creado.') !== null) setKey((k) => k + 1) }} /></Card>
    </>
  )
}

const CATEGORIES = [['pecho', 'Pecho'], ['espalda', 'Espalda'], ['hombros', 'Hombros'], ['biceps', 'Bíceps'], ['triceps', 'Tríceps'], ['piernas', 'Piernas'], ['gluteos', 'Glúteos'], ['abdomen', 'Abdomen'], ['cardio', 'Cardio'], ['movilidad', 'Movilidad'], ['funcional', 'Entrenamiento funcional']]

export function VideosPage() {
  const { data, loading, error, reload } = useFetch<any>('/coach/videos'); const { busy, msg, run } = useAction()
  const [category, setCategory] = useState('pecho'); const [exId, setExId] = useState('new'); const [name, setName] = useState(''); const [technique, setTechnique] = useState('')
  const [visibility, setVisibility] = useState('private'); const [file, setFile] = useState<File | null>(null); const [errs, setErrs] = useState('')
  const list = useFetch<any>(`/exercises?category=${category}&per_page=100`)
  const exercises = list.data?.data ?? []
  const reset = () => { setName(''); setTechnique(''); setFile(null); setExId('new') }
  const submit = async () => {
    setErrs('')
    if (!file) return setErrs('Elige el archivo de video.')
    if (file.size > 100 * 1048576) return setErrs('El video pesa más de 100 MB. Grábalo más corto o en menor calidad.')
    if (exId === 'new' && name.trim().length < 2) return setErrs('Escribe el nombre del ejercicio.')
    const ok = await run(async () => {
      let id = exId === 'new' ? 0 : Number(exId); let title = exercises.find((x: any) => String(x.id) === exId)?.name ?? name.trim()
      if (exId === 'new') { const r = await api<any>('/coach/exercises', { method: 'POST', body: { category, name: name.trim(), technique: technique.trim() || undefined } }); id = r.data.id }
      await api('/coach/videos', { method: 'POST', body: toFormData({ title: `${title} · técnica`, exercise_id: String(id), visibility, file }) })
    }, 'Técnica subida. Tus alumnos la verán en sus rutinas.')
    if (ok !== null) { reset(); reload(); list.reload() }
  }
  return (
    <Page title="Videos y técnicas"><Flash msg={msg} />
      <Card title="Subir la técnica de un ejercicio">
        <p className="muted">Elige el grupo muscular y el ejercicio (o crea uno nuevo), graba o sube tu video y escribe la técnica. Tus alumnos lo verán dentro de su rutina, debajo del ejercicio.</p>
        {errs && <div className="alert alert-error" role="alert">{errs}</div>}
        <div className="field"><label htmlFor="cat">1. Grupo muscular</label><select id="cat" value={category} onChange={(e) => { setCategory(e.target.value); setExId('new') }}>{CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="exs">2. Ejercicio</label><select id="exs" value={exId} onChange={(e) => setExId(e.target.value)}><option value="new">➕ Crear ejercicio nuevo…</option>{exercises.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        {exId === 'new' && <><div className="field"><label htmlFor="exn">Nombre del ejercicio</label><input id="exn" value={name} maxLength={160} onChange={(e) => setName(e.target.value)} placeholder="Ej. Press de banca plano" /></div>
          <div className="field"><label htmlFor="ext">3. Técnica (cómo se hace)</label><textarea id="ext" rows={4} value={technique} maxLength={5000} onChange={(e) => setTechnique(e.target.value)} placeholder="Posición inicial, recorrido, respiración, errores a evitar…" /></div></>}
        <div className="field"><label htmlFor="vis">Quién puede verlo</label><select id="vis" value={visibility} onChange={(e) => setVisibility(e.target.value)}><option value="private">Solo mis alumnos con plan que incluya videos</option><option value="public">Público</option></select></div>
        <div className="field"><label htmlFor="vf">4. Video (MP4, WebM o MOV, máx. 100 MB)</label><input id="vf" type="file" accept="video/mp4,video/webm,video/quicktime" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
        <Button loading={busy} onClick={() => void submit()}>Subir técnica</Button>
      </Card>
      <h2>Mis videos</h2>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Aún no subes videos." cols={[{ key: 'title', label: 'Título' }, { key: 'exercise_name', label: 'Ejercicio vinculado', render: (r: any) => r.exercise_name ?? 'Sin ejercicio' }, { key: 'visibility', label: 'Visibilidad', render: (r: any) => r.visibility === 'public' ? 'Público' : 'Privado' }, { key: 'size_bytes', label: 'Tamaño', render: (r: any) => `${(r.size_bytes / 1048576).toFixed(1)} MB` },
        { key: 'a', label: '', render: (r: any) => <Confirm label="Eliminar" text="¿Eliminar este video?" onYes={() => void run(async () => { await api(`/coach/videos/${r.id}`, { method: 'DELETE' }); reload() }, 'Video eliminado.')} /> }]} /></Loading>
    </Page>
  )
}

export function CoachCalendarPage() {
  const av = useFetch<any>('/coach/availability'); const ap = useFetch<any>('/appointments'); const { busy, msg, run } = useAction(); const days = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
  return (
    <Page title="Calendario"><Flash msg={msg} />
      <Card title="Mi disponibilidad semanal"><DataTable rows={av.data?.data ?? []} empty="Define tus horarios para que los alumnos puedan agendar." cols={[{ key: 'day_of_week', label: 'Día', render: (r: any) => days[r.day_of_week] }, { key: 'start_time', label: 'Desde' }, { key: 'end_time', label: 'Hasta' }, { key: 'modality', label: 'Modalidad' }, { key: 'a', label: '', render: (r: any) => <Confirm label="Quitar" text="¿Quitar horario?" onYes={() => void run(async () => { await api(`/coach/availability/${r.id}`, { method: 'DELETE' }); av.reload() })} /> }]} />
        <SchemaForm busy={busy} submitLabel="Agregar bloque" fields={[{ name: 'day_of_week', label: 'Día', type: 'select', required: true, options: days.slice(1).map((d, i) => ({ value: String(i + 1), label: d })) }, { name: 'start_time', label: 'Desde', type: 'time', required: true }, { name: 'end_time', label: 'Hasta', type: 'time', required: true }, { name: 'modality', label: 'Modalidad', type: 'select', required: true, options: opts([['virtual', 'Virtual'], ['presencial', 'Presencial']]) }]}
          onSubmit={async (v) => { if (await run(() => api('/coach/availability', { method: 'POST', body: { ...v, day_of_week: Number(v.day_of_week) } }), 'Bloque agregado.') !== null) av.reload() }} /></Card>
      <Card title="Sesiones agendadas"><DataTable rows={ap.data?.data ?? []} empty="Sin sesiones." cols={[{ key: 'starts_at', label: 'Inicio', render: (r: any) => fdate(r.starts_at) }, { key: 'first_name', label: 'Alumno', render: (r: any) => `${r.first_name} ${r.last_name}` }, { key: 'modality', label: 'Modalidad' }, { key: 'status', label: 'Estado' },
        { key: 'a', label: '', render: (r: any) => r.status === 'scheduled' && <Confirm label="Cancelar" text="Se notificará al alumno. ¿Cancelar?" onYes={() => void run(async () => { await api(`/appointments/${r.id}/cancel`, { method: 'POST' }); ap.reload() })} /> }]} /></Card>
    </Page>
  )
}

export function PlansPage() {
  const plans = useFetch<any>('/coach/plans'); const cp = useFetch<any>('/coach/coupons'); const { busy, msg, run } = useAction(); const [edit, setEdit] = useState<any>(null); const [errs, setErrs] = useState<Record<string, string[]>>({})
  const fields = [{ name: 'name', label: 'Nombre', required: true }, { name: 'tier', label: 'Tipo', type: 'select' as const, required: true, options: opts([['basic', 'Básico'], ['premium', 'Premium'], ['custom', 'Personalizado'], ['individual', 'Individual']]) }, { name: 'description', label: 'Descripción', type: 'textarea' as const },
    { name: 'price', label: 'Precio (MXN, mínimo 10)', type: 'number' as const, required: true }, { name: 'period', label: 'Periodo', type: 'select' as const, required: true, options: opts([['monthly', 'Mensual'], ['quarterly', 'Trimestral'], ['annual', 'Anual'], ['one_time', 'Pago único (días personalizados)']]) },
    { name: 'duration_days', label: 'Días (solo pago único)', type: 'number' as const }, { name: 'session_count', label: 'Número de sesiones', type: 'number' as const }, { name: 'benefits', label: 'Beneficios (separados por coma)' }, { name: 'includes_routines', label: 'Incluye rutinas', type: 'checkbox' as const }, { name: 'includes_videos', label: 'Incluye videos', type: 'checkbox' as const }]
  const save = async (v: Record<string, any>) => { const body = { ...v, price_cents: Math.round(Number(v.price) * 100), benefits: String(v.benefits ?? '').split(',').map((x) => x.trim()).filter(Boolean), includes_routines: !!v.includes_routines, includes_videos: !!v.includes_videos, session_count: v.session_count === '' ? null : v.session_count, duration_days: v.duration_days === '' ? null : v.duration_days }
    try { await api(edit?.id ? `/coach/plans/${edit.id}` : '/coach/plans', { method: edit?.id ? 'PUT' : 'POST', body }); setErrs({}); setEdit(null); plans.reload(); await run(async () => 0, 'Plan guardado.') } catch (e) { if (e instanceof ApiError) setErrs(e.fieldErrors); await run(() => Promise.reject(e)) } }
  return (
    <Page title="Planes y membresías" actions={<Button onClick={() => setEdit({})}>Nuevo plan</Button>}><Flash msg={msg} />
      <Loading loading={plans.loading} error={plans.error}><DataTable rows={plans.data?.data ?? []} empty="Crea tu primer plan para poder vender." cols={[{ key: 'name', label: 'Plan' }, { key: 'price_cents', label: 'Precio', render: (r: any) => money(r.price_cents) }, { key: 'period', label: 'Periodo' }, { key: 'session_count', label: 'Sesiones' }, { key: 'is_active', label: 'Activo', render: (r: any) => (r.is_active ? 'Sí' : 'No') },
        { key: 'a', label: '', render: (r: any) => <div className="row"><Button variant="ghost" onClick={() => setEdit({ ...r, price: r.price_cents / 100, benefits: (r.benefits ?? []).join(', ') })}>Editar</Button><Confirm label="Eliminar" text="Las membresías vendidas conservan su precio. ¿Eliminar plan?" onYes={() => void run(async () => { await api(`/coach/plans/${r.id}`, { method: 'DELETE' }); plans.reload() })} /></div> }]} /></Loading>
      {edit && <Modal title={edit.id ? 'Editar plan' : 'Nuevo plan'} onClose={() => setEdit(null)}><SchemaForm busy={busy} submitLabel="Guardar" fields={fields} fieldErrors={errs} initial={{ tier: 'basic', period: 'monthly', includes_routines: true, includes_videos: true, ...edit }} onSubmit={save} /></Modal>}
      <h2 style={{ marginTop: '1.25rem' }}>Cupones y pruebas gratuitas</h2>
      <DataTable rows={cp.data?.data ?? []} empty="Sin cupones." cols={[{ key: 'code', label: 'Código' }, { key: 'discount_type', label: 'Tipo' }, { key: 'discount_value', label: 'Valor' }, { key: 'redeemed_count', label: 'Usos' }, { key: 'is_active', label: 'Activo', render: (r: any) => <input type="checkbox" aria-label={`Activar ${r.code}`} checked={r.is_active} onChange={(e) => void run(async () => { await api(`/coach/coupons/${r.id}`, { method: 'PUT', body: { is_active: e.target.checked } }); cp.reload() })} /> }]} />
      <Card title="Nuevo cupón"><SchemaForm busy={busy} submitLabel="Crear" fields={[{ name: 'code', label: 'Código (letras y números)', required: true }, { name: 'discount_type', label: 'Tipo', type: 'select', required: true, options: opts([['percent', 'Porcentaje (1-90)'], ['fixed', 'Monto fijo (centavos)'], ['trial', 'Prueba gratuita (días 1-30)']]) }, { name: 'discount_value', label: 'Valor', type: 'number', required: true }, { name: 'max_redemptions', label: 'Máximo de usos', type: 'number' }]}
        onSubmit={async (v) => { if (await run(() => api('/coach/coupons', { method: 'POST', body: v }), 'Cupón creado.') !== null) cp.reload() }} /></Card>
    </Page>
  )
}

export function FinancePage() {
  const sum = useFetch<any>('/coach/finance/summary'); const pay = useFetch<any>('/coach/finance/payments'); const po = useFetch<any>('/coach/payouts'); const hist = useFetch<any>('/coach/finance/history'); const { busy, msg, run } = useAction(); const s = sum.data?.data
  return (
    <Page title="Finanzas"><Flash msg={msg} />
      <Loading loading={sum.loading} error={sum.error}>{s && <div className="stats"><Stat label="Saldo disponible" value={money(s.available_cents)} /><Stat label="En retención" value={money(s.pending_cents)} /><Stat label="Ingresos brutos confirmados" value={money(s.gross_confirmed_cents)} /><Stat label="Comisión de plataforma" value={money(s.platform_fees_cents)} />
        <Stat label="Ingreso neto" value={money(s.net_income_cents)} /><Stat label="Reembolsos" value={money(s.refunded_cents)} /><Stat label="Retiros solicitados" value={money(s.payouts_requested_cents)} /><Stat label="Retiros pagados" value={money(s.payouts_paid_cents)} /></div>}</Loading>
      <p className="muted">Comisión actual: {s ? (s.current_rate_bps / 100).toFixed(2) : '—'} %. Los ingresos pasan a saldo disponible al terminar el periodo de retención.</p>
      <Card title="Solicitar retiro"><SchemaForm busy={busy} submitLabel="Solicitar" fields={[{ name: 'amount', label: 'Monto (MXN, mínimo 100)', type: 'number', required: true }]} onSubmit={async (v) => { if (await run(() => api('/coach/payouts', { method: 'POST', body: { amount_cents: Math.round(Number(v.amount) * 100) } }), 'Retiro solicitado.') !== null) { sum.reload(); po.reload(); hist.reload() } }} /></Card>
      <h2>Retiros</h2><DataTable rows={po.data?.data ?? []} empty="Sin retiros." cols={[{ key: 'requested_at', label: 'Fecha', render: (r: any) => fdate(r.requested_at) }, { key: 'amount_cents', label: 'Monto', render: (r: any) => money(r.amount_cents) }, { key: 'status', label: 'Estado' }, { key: 'rejection_reason', label: 'Motivo' }]} />
      <h2>Pagos recibidos</h2><DataTable rows={pay.data?.data ?? []} empty="Sin pagos." cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'plan', label: 'Plan' }, { key: 'first_name', label: 'Alumno' }, { key: 'amount_cents', label: 'Bruto', render: (r: any) => money(r.amount_cents) }, { key: 'platform_cents', label: 'Comisión', render: (r: any) => money(r.platform_cents) }, { key: 'coach_cents', label: 'Neto', render: (r: any) => money(r.coach_cents) }, { key: 'status', label: 'Estado' }]} />
      <h2>Historial financiero</h2><DataTable rows={hist.data?.data ?? []} empty="Sin movimientos." cols={[{ key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }, { key: 'description', label: 'Concepto' }, { key: 'account', label: 'Cuenta' }, { key: 'amount_cents', label: 'Importe', render: (r: any) => money(r.amount_cents) }]} />
    </Page>
  )
}

export function CoachStatsPage() {
  const { data, loading, error } = useFetch<any>('/coach/stats'); const s = data?.data
  return (
    <Page title="Estadísticas"><Loading loading={loading} error={error}>{s && <>
      <div className="stats"><Stat label="Alumnos activos" value={s.active_students} /><Stat label="Membresías activas" value={s.memberships_active} /><Stat label="Por vencer (7 d)" value={s.memberships_expiring_7d} /><Stat label="Entrenamientos (7 d)" value={s.workouts_logged_7d} /></div>
      <Card title={`Rango: ${s.rank.rank} (${s.rank.score} pts)`}><p className="muted">{s.rank.note}</p><DataTable rows={Object.entries(s.rank.components).map(([k, v]) => ({ id: k, k: k.replace(/_/g, ' '), v }))} cols={[{ key: 'k', label: 'Criterio' }, { key: 'v', label: 'Puntos' }]} />
        <p className="muted">Umbrales: {Object.entries(s.rank.thresholds).map(([k, v]) => `${k} ≥ ${v}`).join(' · ')}</p></Card></>}</Loading></Page>
  )
}

export function AssistantPage() {
  const { data, loading, error, reload } = useFetch<any>('/coach/assistant/suggestions'); const { busy, msg, run } = useAction()
  return (
    <Page title="Coach Inteligente" actions={<Button loading={busy} onClick={() => void run(async () => { const r = await api<any>('/coach/assistant/generate', { method: 'POST' }); reload(); return r }, 'Análisis actualizado.')}>Analizar ahora</Button>}>
      <div className="alert alert-ok">Sugerencias basadas en reglas sobre la actividad de tus alumnos. Nunca modifican rutinas ni sustituyen tu criterio profesional; no son diagnósticos médicos.</div><Flash msg={msg} />
      <Loading loading={loading} error={error}>{data?.data?.length ? data.data.map((x: any) => <Card key={x.id}><div className="row"><span className="chip">{x.kind}</span><span className="muted">{fdate(x.created_at)} · {x.status}</span></div><p>{x.content}</p>
        {x.status === 'proposed' && <div className="row"><Button variant="ghost" onClick={() => void run(async () => { await api(`/coach/assistant/suggestions/${x.id}`, { method: 'POST', body: { decision: 'approve' } }); reload() }, 'Aprobada: aplícala tú mismo en la rutina si procede.')}>Aprobar</Button><Button variant="ghost" onClick={() => void run(async () => { await api(`/coach/assistant/suggestions/${x.id}`, { method: 'POST', body: { decision: 'dismiss' } }); reload() })}>Descartar</Button></div>}</Card>) : <EmptyState>Sin sugerencias. Pulsa “Analizar ahora”.</EmptyState>}</Loading>
    </Page>
  )
}

export function ReviewsPage() {
  const { data, loading, error, reload } = useFetch<any>('/coach/reviews'); const { msg, run } = useAction()
  return (
    <Page title="Reseñas"><Flash msg={msg} /><Loading loading={loading} error={error}>{data?.data?.length ? data.data.map((r: any) => <Card key={r.id}><strong>{'★'.repeat(r.rating)}</strong> <span className="muted">{fdate(r.created_at)} · {r.status}</span><p>{r.comment}</p>
      {r.coach_reply ? <p className="muted">Tu respuesta: {r.coach_reply}</p> : <Button variant="ghost" onClick={async () => { const t = window.prompt('Tu respuesta pública:'); if (t) await run(async () => { await api(`/coach/reviews/${r.id}/reply`, { method: 'POST', body: { reply: t } }); reload() }, 'Respuesta publicada.') }}>Responder</Button>}
      <Button variant="ghost" onClick={() => void run(() => api('/reports', { method: 'POST', body: { subject_type: 'review', subject_id: r.id, reason: 'reseña_abusiva', description: 'Reseña que podría incumplir las normas de la comunidad.' } }), 'Reportada a administración.')}>Reportar</Button></Card>) : <EmptyState>Aún no tienes reseñas.</EmptyState>}</Loading></Page>
  )
}

export function CrmPage() {
  const { data, loading, error, reload } = useFetch<any>('/coach/crm'); const { busy, msg, run } = useAction()
  const stages: Record<string, string> = { new: 'Nuevo', contacted: 'Contactado', trial: 'En prueba', won: 'Ganado', lost: 'Perdido' }
  return (
    <Page title="CRM"><Flash msg={msg} />
      <Card title="Nuevo prospecto"><SchemaForm busy={busy} submitLabel="Agregar" fields={[{ name: 'name', label: 'Nombre', required: true }, { name: 'contact', label: 'Contacto' }, { name: 'notes', label: 'Notas', type: 'textarea' }, { name: 'next_followup_at', label: 'Próximo seguimiento', type: 'datetime-local' }]} onSubmit={async (v) => { if (await run(() => api('/coach/crm/leads', { method: 'POST', body: v }), 'Prospecto agregado.') !== null) reload() }} /></Card>
      <Loading loading={loading} error={error}><DataTable rows={data?.data ?? []} empty="Sin prospectos." cols={[{ key: 'name', label: 'Nombre' }, { key: 'contact', label: 'Contacto' }, { key: 'stage', label: 'Etapa', render: (r: any) => <select aria-label={`Etapa ${r.name}`} value={r.stage} onChange={(e) => void run(async () => { await api(`/coach/crm/leads/${r.id}`, { method: 'PUT', body: { stage: e.target.value } }); reload() })}>{Object.entries(stages).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select> },
        { key: 'next_followup_at', label: 'Seguimiento', render: (r: any) => fdate(r.next_followup_at) }, { key: 'a', label: '', render: (r: any) => <Confirm label="Eliminar" text="¿Eliminar prospecto?" onYes={() => void run(async () => { await api(`/coach/crm/leads/${r.id}`, { method: 'DELETE' }); reload() })} /> }]} />
        <h2 style={{ marginTop: '1.25rem' }}>Tareas pendientes</h2>
        <DataTable rows={data?.tasks ?? []} empty="Sin tareas." cols={[{ key: 'title', label: 'Tarea' }, { key: 'due_at', label: 'Vence', render: (r: any) => fdate(r.due_at) }, { key: 'a', label: '', render: (r: any) => <Button variant="ghost" onClick={() => void run(async () => { await api(`/coach/crm/tasks/${r.id}/done`, { method: 'POST' }); reload() })}>Hecha</Button> }]} />
        <Card title="Nueva tarea"><SchemaForm busy={busy} submitLabel="Agregar" fields={[{ name: 'title', label: 'Tarea', required: true }, { name: 'due_at', label: 'Vence', type: 'datetime-local' }]} onSubmit={async (v) => { if (await run(() => api('/coach/crm/tasks', { method: 'POST', body: v }), 'Tarea agregada.') !== null) reload() }} /></Card></Loading>
    </Page>
  )
}
export { Pager }


// Asignar rutina: o bien se elige la plantilla (desde un alumno) o bien el alumno (desde una plantilla).
function AssignModal({ student, plan, onClose }: { student?: any; plan?: any; onClose: () => void }) {
  const plans = useFetch<any>(student ? '/coach/workout-plans' : null); const students = useFetch<any>(plan ? '/coach/students' : null)
  const { busy, msg, run } = useAction(); const [pick, setPick] = useState('')
  const templates = [...(plans.data?.data ?? [])].filter((p: any) => !p.student_id && p.status !== 'archived').sort((a: any, b: any) => levelOrder(a.level) - levelOrder(b.level) || a.name.localeCompare(b.name))
  const active = (students.data?.data ?? []).filter((s: any) => s.status === 'active')
  const options = student ? templates.map((p: any) => ({ value: String(p.id), label: `${levelLabel(p.level)} · ${p.name}` })) : active.map((s: any) => ({ value: String(s.id), label: `${s.first_name} ${s.last_name}` }))
  return (
    <Modal title={student ? `Asignar rutina a ${student.first_name}` : `Asignar «${plan.name}» a un alumno`} onClose={onClose}><Flash msg={msg} />
      <Loading loading={plans.loading || students.loading} error={plans.error || students.error}>
        {options.length ? <>
          <div className="field"><label>{student ? 'Plantilla (de principiante hacia adelante)' : 'Alumno'}<select value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Selecciona…</option>{options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label></div>
          <p className="muted">Se crea una copia para el alumno y recibe una notificación. El alumno solo aparece aquí después de contratar y pagar un plan contigo.</p>
          <Button loading={busy} disabled={!pick} onClick={async () => { const ok = await run(() => api(`/coach/workout-plans/${student ? pick : plan.id}/duplicate`, { method: 'POST', body: { student_id: Number(student ? student.id : pick) } }), 'Rutina asignada.'); if (ok !== null) setTimeout(onClose, 800) }}>Asignar</Button>
        </> : <EmptyState>{student ? 'Aún no tienes plantillas. Créalas en «Crear rutinas» (nivel principiante, intermedio o avanzado).' : 'Aún no tienes alumnos activos. Se vinculan cuando contratan y pagan uno de tus planes.'}</EmptyState>}
      </Loading>
    </Modal>
  )
}

// Código QR del coach: el alumno lo escanea, ve tus planes y precios, paga y queda vinculado contigo.
export function InvitePage() {
  const { data, loading, error } = useFetch<any>('/coach/profile'); const p = data?.data?.profile
  const url = p?.slug ? `${window.location.origin}/c/${p.slug}` : ''
  const [png, setPng] = useState(''); const [copied, setCopied] = useState(false)
  useEffect(() => { if (url) void QRCode.toDataURL(url, { width: 720, margin: 2, errorCorrectionLevel: 'M' }).then(setPng) }, [url])
  return (
    <Page title="Invitar alumnos"><Loading loading={loading} error={error}>{p && <>
      {!p.is_public && <div className="alert alert-error">Tu perfil aún no es público, por lo que el QR no mostrará tus planes hasta que FITNESS PRO apruebe tu solicitud ({p.application_status}).</div>}
      <div className="grid">
        <Card title="Tu código QR">{png ? <img src={png} alt={`Código QR para unirse con ${p.slug}`} width={260} height={260} style={{ background: '#fff', borderRadius: 4, maxWidth: '100%', height: 'auto' }} /> : <p className="muted">Generando…</p>}
          <div className="row" style={{ marginTop: '.75rem' }}>{png && <a className="btn btn-primary" href={png} download={`fitnesspro-qr-${p.slug}.png`}>Descargar QR</a>}
            <Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }) }}>{copied ? '¡Copiado!' : 'Copiar enlace'}</Button>
            <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(`Entrena conmigo en FITNESS PRO: ${url}`)}`} target="_blank" rel="noreferrer">Enviar por WhatsApp</a></div>
          <p className="muted" style={{ wordBreak: 'break-all' }}>{url}</p></Card>
        <Card title="Cómo funciona">
          <ol><li>Tu alumno escanea el QR o abre tu enlace.</li><li>Se registra (o entra) y ve tus planes con el precio que tú definiste.</li><li>Paga primero. Al confirmarse el pago queda vinculado contigo.</li><li>Tú lo ves en «Mis alumnos» y le asignas rutinas, de principiante hacia adelante.</li></ol>
          <p className="muted">Tus precios los defines en «Planes». FITNESS PRO descuenta su comisión automáticamente de cada pago; tú no tienes que transferir nada.</p></Card>
      </div></>}</Loading></Page>
  )
}
