import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState } from '../../components/ui/Card'
import { Confirm, DataTable, Flash, Loading, Modal, Page, Pager, SchemaForm, type Col } from '../../components/ui/Kit'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ApiError, api, fdate } from '../../lib/api'
import { useAction, useFetch } from '../../lib/hooks'
import { useAuth } from '../../stores/auth'
import { useTheme } from '../../stores/theme'

// ---------- Biblioteca de ejercicios (alumno y coach) ----------
const CATS = ['pecho', 'espalda', 'hombros', 'biceps', 'triceps', 'piernas', 'gluteos', 'abdomen', 'cardio', 'movilidad', 'funcional']
export function LibraryPage() {
  const [cat, setCat] = useState(''); const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [open, setOpen] = useState<number | null>(null)
  const { data, loading, error } = useFetch<any>(`/exercises?page=${page}&category=${cat}&q=${encodeURIComponent(q)}`)
  return (
    <Page title="Biblioteca de ejercicios">
      <div className="filters">
        <div className="field"><label>Buscar<input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} /></label></div>
        <div className="field"><label>Categoría<select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }}><option value="">Todas</option>{CATS.map((c) => <option key={c} value={c}>{c}</option>)}</select></label></div>
      </div>
      <Loading loading={loading} error={error}>
        {data?.data?.length ? <div className="coach-grid">{data.data.map((e: any) => (
          <Card key={e.id}><h3>{e.name}</h3><span className="chip">{e.category_name}</span><p className="muted">{e.description || 'Sin descripción'}</p><Button variant="ghost" onClick={() => setOpen(e.id)}>Ver detalle</Button></Card>))}</div> : <EmptyState>No hay ejercicios con esos filtros.</EmptyState>}
        <Pager meta={data} onPage={setPage} />
      </Loading>
      {open && <ExerciseDetail id={open} onClose={() => setOpen(null)} />}
    </Page>
  )
}

function ExerciseDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, loading, error } = useFetch<any>(`/exercises/${id}`)
  const [url, setUrl] = useState<string | null>(null); const { msg, run } = useAction()
  const e = data?.data
  return (
    <Modal title={e?.name ?? 'Ejercicio'} onClose={onClose}>
      <Loading loading={loading} error={error}>{e && <>
        <p>{e.description}</p>
        {([['Instrucciones', e.instructions], ['Técnica', e.technique], ['Errores frecuentes', e.common_mistakes], ['Seguridad', e.safety_notes], ['Variaciones', e.variations]] as const).map(([t, v]) => v && <p key={t}><strong>{t}:</strong> {v}</p>)}
        <p className="muted">Músculos: {(e.muscles ?? []).join(', ') || '—'} · Equipo: {(e.equipment ?? []).join(', ') || '—'}</p>
        <Flash msg={msg} />
        {e.videos?.map((v: any) => <div key={v.id} className="row"><span>{v.title}</span><Button variant="ghost" onClick={async () => { const r = await run(() => api<any>(`/videos/${v.id}/link`)); if (r) setUrl(r.data.url) }}>Reproducir</Button></div>)}
        {url && <video src={url} controls style={{ width: '100%', marginTop: '.75rem', borderRadius: 8 }} />}
      </>}</Loading>
    </Modal>
  )
}

// ---------- Mensajes ----------
export function ChatPage() {
  const me = useAuth((s) => s.user)!
  const convs = useFetch<any>('/conversations'); const [sel, setSel] = useState<number | null>(null)
  const [msgs, setMsgs] = useState<any[]>([]); const [text, setText] = useState(''); const { msg, run } = useAction(); const file = useRef<HTMLInputElement>(null)
  const load = async (id: number) => { const r = await api<any>(`/conversations/${id}/messages`); setMsgs(r.data) }
  // Actualización por sondeo cada 5 s. Con Laravel Reverb configurado (VITE_REVERB_*) se puede sustituir por Echo.
  useEffect(() => { if (!sel) return; void load(sel); const t = setInterval(() => void load(sel), 5000); return () => clearInterval(t) }, [sel])
  const send = async () => { if (!sel || (!text && !file.current?.files?.[0])) return; const f = new FormData(); if (text) f.append('body', text); if (file.current?.files?.[0]) f.append('file', file.current.files[0])
    const ok = await run(() => api(`/conversations/${sel}/messages`, { method: 'POST', body: f })); if (ok !== null) { setText(''); if (file.current) file.current.value = ''; void load(sel); convs.reload() } }
  return (
    <Page title="Mensajes">
      <Flash msg={msg} />
      <div className="chat">
        <div className="chat-list"><Loading loading={convs.loading} error={convs.error}>{convs.data?.data?.length ? convs.data.data.map((c: any) => (
          <Button key={c.id} variant={sel === c.id ? 'primary' : 'ghost'} onClick={() => setSel(c.id)}>{c.first_name} {c.last_name}{c.unread ? ` (${c.unread})` : ''}</Button>)) : <EmptyState>Aún no tienes conversaciones. Se habilitan al contratar o tener alumnos.</EmptyState>}</Loading></div>
        <Card>{sel ? <>
          <div className="msgs">{msgs.map((m) => <div key={m.id} className={`msg ${m.sender_id === me.id ? 'me' : ''}`}>{m.body}{m.attachment_id && <div><Button variant="ghost" onClick={async () => { const r = await fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'}/attachments/${m.attachment_id}`, { headers: { Authorization: `Bearer ${useAuth.getState().token}` } }); window.open(URL.createObjectURL(await r.blob())) }}>Ver adjunto</Button></div>}<small className="muted"> {fdate(m.created_at)}</small></div>)}</div>
          <div className="row"><input style={{ flex: 1 }} aria-label="Mensaje" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void send()} /><input type="file" ref={file} accept="image/jpeg,image/png,application/pdf" aria-label="Adjuntar" /><Button onClick={send}>Enviar</Button></div>
          <Confirm label="Reportar conversación" text="¿Reportar esta conversación a soporte?" onYes={() => void run(() => api('/reports', { method: 'POST', body: { subject_type: 'message', subject_id: msgs[0]?.id, reason: 'mensaje_inapropiado', description: 'Reporte desde el chat: conducta inapropiada.' } }), 'Reporte enviado.')} />
        </> : <EmptyState>Selecciona una conversación.</EmptyState>}</Card>
      </div>
    </Page>
  )
}

// ---------- Notificaciones ----------
const TYPES = ['new_routine', 'routine_modified', 'payment_confirmed', 'payment_rejected', 'membership_expiring', 'cert_approved', 'cert_rejected', 'cert_expiring', 'new_message', 'achievement', 'appointment_reminder']
export function NotificationsPage() {
  const [page, setPage] = useState(1); const { data, loading, error, reload } = useFetch<any>(`/notifications?page=${page}`); const prefs = useFetch<any>('/me/notification-preferences'); const { msg, run } = useAction()
  const pref = (t: string) => prefs.data?.data?.find((p: any) => p.type === t) ?? { in_app: true, email: true, push: true }
  return (
    <Page title="Notificaciones" actions={<Button variant="ghost" onClick={async () => { await api('/notifications/read-all', { method: 'POST' }); reload() }}>Marcar todo como leído</Button>}>
      <Loading loading={loading} error={error}>
        {data?.data?.length ? data.data.map((n: any) => <Card key={n.id}><div className="row"><strong>{n.title}</strong>{!n.read_at && <span className="badge badge-wait">Nueva</span>}<span className="muted">{fdate(n.created_at)}</span></div><p>{n.body}</p>
          {!n.read_at && <Button variant="ghost" onClick={async () => { await api(`/notifications/${n.id}/read`, { method: 'POST' }); reload() }}>Marcar leída</Button>}</Card>) : <EmptyState>No tienes notificaciones.</EmptyState>}
        <Pager meta={data} onPage={setPage} />
      </Loading>
      <h2 style={{ marginTop: '1.5rem' }}>Preferencias por canal</h2><Flash msg={msg} />
      <DataTable rows={TYPES.map((t) => ({ id: t, t }))} cols={[{ key: 't', label: 'Tipo' }, ...(['in_app', 'email', 'push'] as const).map((ch) => ({ key: ch, label: ch === 'in_app' ? 'Interna' : ch === 'email' ? 'Correo' : 'Push',
        render: (r: any) => <input type="checkbox" aria-label={`${r.t} ${ch}`} checked={!!pref(r.t)[ch]} onChange={(e) => void run(async () => { await api('/me/notification-preferences', { method: 'PUT', body: { type: r.t, in_app: pref(r.t).in_app, email: pref(r.t).email, push: pref(r.t).push, [ch]: e.target.checked } }); prefs.reload() })} /> }))] as Col<any>[]} />
    </Page>
  )
}

// ---------- Desafíos ----------
export function ChallengesPage() {
  const role = useAuth((s) => s.user!.role); const { data, loading, error, reload } = useFetch<any>('/challenges'); const { busy, msg, run } = useAction(); const [show, setShow] = useState(false)
  return (
    <Page title="Desafíos" actions={role !== 'student' && <Button onClick={() => setShow(true)}>Crear desafío</Button>}>
      <Flash msg={msg} />
      <Loading loading={loading} error={error}>{data?.data?.length ? <div className="coach-grid">{data.data.map((c: any) => (
        <Card key={c.id}><h3>{c.name}</h3><p className="muted">{c.description}</p><p>Meta: {c.target_value} · {c.starts_on} a {c.ends_on} · {c.participants} participante(s)</p>
          {c.mine ? <p>Tu progreso: <strong>{c.mine.progress}/{c.target_value}</strong> {c.mine.completed_at && <span className="badge badge-ok">Completado</span>}</p>
            : role === 'student' && <Button disabled={busy} onClick={() => void run(async () => { await api(`/challenges/${c.id}/join`, { method: 'POST', body: { show_in_leaderboard: false } }); reload() }, 'Te uniste al desafío.')}>Unirme</Button>}</Card>))}</div> : <EmptyState>No hay desafíos activos.</EmptyState>}</Loading>
      {show && <Modal title="Nuevo desafío" onClose={() => setShow(false)}><SchemaForm busy={busy} submitLabel="Crear" fields={[{ name: 'name', label: 'Nombre', required: true }, { name: 'kind', label: 'Tipo', type: 'select', required: true, options: [['constancia_semanal', 'Constancia semanal'], ['entrenamientos', 'Entrenamientos completados'], ['movilidad', 'Movilidad'], ['grupal', 'Reto grupal'], ['objetivo_personal', 'Objetivo personal']].map(([value, label]) => ({ value, label })) },
        { name: 'description', label: 'Descripción', type: 'textarea' }, { name: 'target_value', label: 'Meta (sesiones)', type: 'number', required: true }, { name: 'starts_on', label: 'Inicio', type: 'date', required: true }, { name: 'ends_on', label: 'Fin', type: 'date', required: true }, { name: 'show_leaderboard', label: 'Mostrar clasificación (opcional para participantes)', type: 'checkbox' }]}
        onSubmit={async (v) => { if (await run(() => api('/challenges', { method: 'POST', body: v }), 'Desafío creado.') !== null) { setShow(false); reload() } }} /></Modal>}
    </Page>
  )
}

// ---------- Soporte ----------
export function SupportPage() {
  const { data, reload } = useFetch<any>('/reports'); const { busy, msg, run } = useAction()
  return (
    <Page title="Soporte y reportes">
      <Card title="Nuevo reporte"><Flash msg={msg} /><SchemaForm busy={busy} submitLabel="Enviar reporte" fields={[
        { name: 'subject_type', label: 'Tipo', type: 'select', required: true, options: [['coach', 'Coach'], ['student', 'Alumno'], ['payment', 'Pago'], ['routine', 'Rutina'], ['technical', 'Problema técnico'], ['other', 'Otro']].map(([value, label]) => ({ value, label })) },
        { name: 'reason', label: 'Motivo breve', required: true }, { name: 'description', label: 'Descripción (mín. 10 caracteres)', type: 'textarea', required: true }]}
        onSubmit={async (v) => { if (await run(() => api('/reports', { method: 'POST', body: v }), 'Reporte enviado. Te avisaremos cuando se resuelva.') !== null) reload() }} /></Card>
      <h2 style={{ marginTop: '1.25rem' }}>Mis reportes</h2>
      <DataTable rows={data?.data ?? []} cols={[{ key: 'subject_type', label: 'Tipo' }, { key: 'reason', label: 'Motivo' }, { key: 'status', label: 'Estado' }, { key: 'resolution', label: 'Resolución' }, { key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }]} />
    </Page>
  )
}

// ---------- Configuración ----------
export function SettingsPage() {
  const me = useFetch<any>('/me'); const sessions = useFetch<any>('/auth/sessions'); const hist = useFetch<any>('/auth/login-history'); const { busy, msg, run } = useAction(); const { theme, toggle } = useTheme(); const [errs, setErrs] = useState<Record<string, string[]>>({})
  const p = me.data?.data?.profile; const st = me.data?.data?.student
  return (
    <Page title="Configuración">
      <Flash msg={msg} />
      <Loading loading={me.loading} error={me.error}>{p && <Card title="Mi perfil"><SchemaForm busy={busy} submitLabel="Guardar" initial={{ first_name: p.first_name, last_name: p.last_name, phone: p.phone ?? '', goals: st?.goals ?? '', experience_level: st?.experience_level }}
        fields={[{ name: 'first_name', label: 'Nombre', required: true }, { name: 'last_name', label: 'Apellidos', required: true }, { name: 'phone', label: 'Teléfono' },
          ...(st ? [{ name: 'goals', label: 'Mis objetivos', type: 'textarea' as const }, { name: 'experience_level', label: 'Nivel', type: 'select' as const, options: [['beginner', 'Principiante'], ['intermediate', 'Intermedio'], ['advanced', 'Avanzado']].map(([value, label]) => ({ value, label })) }] : [])]}
        onSubmit={(v) => run(() => api('/me', { method: 'PUT', body: v }), 'Perfil actualizado.')} /></Card>}</Loading>
      <Card title="Apariencia"><Button variant="ghost" onClick={toggle}>Cambiar a modo {theme === 'dark' ? 'claro' : 'oscuro'}</Button></Card>
      <Card title="Cambiar contraseña"><SchemaForm busy={busy} submitLabel="Actualizar" fieldErrors={errs} fields={[{ name: 'current_password', label: 'Contraseña actual', type: 'password', required: true }, { name: 'password', label: 'Nueva contraseña', type: 'password', required: true }, { name: 'password_confirmation', label: 'Confirmar', type: 'password', required: true }]}
        onSubmit={async (v) => { try { await api('/auth/change-password', { method: 'POST', body: v }); await run(async () => 0, 'Contraseña actualizada.'); setErrs({}) } catch (e) { if (e instanceof ApiError) setErrs(e.fieldErrors); await run(() => Promise.reject(e)) } }} /></Card>
      <Card title="Sesiones por dispositivo"><DataTable rows={sessions.data?.data ?? []} cols={[{ key: 'name', label: 'Dispositivo', render: (r: any) => `${(r.device_name || r.name).slice(0, 40)}${r.current ? ' (este)' : ''}` }, { key: 'ip_address', label: 'IP' }, { key: 'last_used_at', label: 'Último uso', render: (r: any) => fdate(r.last_used_at) },
        { key: 'a', label: '', render: (r: any) => !r.current && <Confirm label="Cerrar" text="¿Cerrar esa sesión?" onYes={() => void run(async () => { await api(`/auth/sessions/${r.id}`, { method: 'DELETE' }); sessions.reload() })} /> }]} />
        <Confirm label="Cerrar todas las demás" text="¿Cerrar las demás sesiones?" onYes={() => void run(async () => { await api('/auth/sessions/revoke-others', { method: 'POST' }); sessions.reload() }, 'Listo.')} /></Card>
      <Card title="Historial de accesos"><DataTable rows={(hist.data?.data ?? []).map((h: any, i: number) => ({ id: i, ...h }))} cols={[{ key: 'outcome', label: 'Resultado' }, { key: 'ip_address', label: 'IP' }, { key: 'created_at', label: 'Fecha', render: (r: any) => fdate(r.created_at) }]} /></Card>
    </Page>
  )
}

export { StatusBadge }
