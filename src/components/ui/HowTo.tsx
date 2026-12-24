import { useEffect, useState } from 'react'
import { ApiError, api } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { Button } from './Button'
import { Loading, Modal } from './Kit'

// Técnica del ejercicio: video (el del coach del plan, si lo grabó), técnica, errores comunes y seguridad.
export function HowToContent({ exerciseId, videoId }: { exerciseId: number; videoId?: number | null }) {
  const { data, loading, error } = useFetch<any>(`/exercises/${exerciseId}`)
  const ex = data?.data
  const vid: number | undefined = videoId ?? ex?.videos?.[0]?.id
  const [src, setSrc] = useState<string | null>(null)
  const [vErr, setVErr] = useState('')
  useEffect(() => {
    if (!vid) return
    let alive = true
    api<any>(`/videos/${vid}/link`)
      .then((r) => { if (alive) setSrc(r.data.url) })
      .catch((e) => { if (alive) setVErr(e instanceof ApiError && e.status === 403 ? 'Tu membresía actual no incluye los videos de este coach.' : 'No se pudo cargar el video. Inténtalo de nuevo.') })
    return () => { alive = false }
  }, [vid])
  return (
    <Loading loading={loading} error={error}>{ex && <div className="howto">
      {vid ? (src ? <video className="howto-video" controls playsInline preload="metadata" src={src} />
        : vErr ? <div className="alert alert-error">{vErr}</div> : <p className="muted">Cargando video…</p>)
        : <p className="muted">Tu coach aún no subió el video de este ejercicio. Aquí tienes la técnica paso a paso.</p>}
      {ex.technique && <><h3>Técnica</h3><p>{ex.technique}</p></>}
      {ex.common_mistakes && <><h3>Errores comunes</h3><p>{ex.common_mistakes}</p></>}
      {ex.safety_notes && <><h3>Seguridad</h3><p>{ex.safety_notes}</p></>}
    </div>}</Loading>
  )
}

// Botón con ventana (para listas del coach).
export function HowToButton({ exerciseId, name, videoId }: { exerciseId: number; name: string; videoId?: number | null }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>Ver cómo se hace</Button>
      {open && <Modal title={name} onClose={() => setOpen(false)}><HowToContent exerciseId={exerciseId} videoId={videoId} /></Modal>}
    </>
  )
}

// Tarjeta de ejercicio de la rutina: nombre, series, repeticiones y, abajo, "Cómo hacerlo / técnica" con el video ahí mismo.
export function ExerciseCard({ e, index }: { e: any; index: number }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="ex-card">
      <header className="ex-head"><span className="ex-num">{index + 1}</span><h4>{e.name}</h4></header>
      <dl className="ex-meta">
        <div><dt>Series</dt><dd>{e.sets}</dd></div>
        <div><dt>Repeticiones</dt><dd>{e.reps}</dd></div>
        <div><dt>Descanso</dt><dd>{e.rest_seconds != null ? `${e.rest_seconds} s` : '—'}</dd></div>
        {e.target_load && <div><dt>Carga</dt><dd>{e.target_load}</dd></div>}
      </dl>
      {(e.instructions || e.observations) && <p className="ex-notes">{[e.instructions, e.observations].filter(Boolean).join(' · ')}</p>}
      <button type="button" className="ex-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>Cómo hacerlo / técnica</span><span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>
      {open && <HowToContent exerciseId={e.exercise_id} videoId={e.video_id} />}
    </article>
  )
}
