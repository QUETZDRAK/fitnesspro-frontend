import { useState, type ReactNode } from 'react'
import { Button } from './Button'
import { Card } from './Card'
import { TextField } from './TextField'

export function Page({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <>
      <div className="page-head"><h1>{title}</h1><div>{actions}</div></div>
      {children}
    </>
  )
}

export function Loading({ loading, error, children }: { loading: boolean; error: string | null; children: ReactNode }) {
  if (error) return <div className="alert alert-error" role="alert">{error}</div>
  if (loading) return <p className="muted" role="status">Cargando…</p>
  return <>{children}</>
}

export function Flash({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null
  return <div className={`alert ${msg.ok ? 'alert-ok' : 'alert-error'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</div>
}

export interface Col<T> { key: string; label: string; render?: (row: T) => ReactNode }
export function DataTable<T extends Record<string, any>>({ cols, rows, empty = 'Sin registros.' }: { cols: Col<T>[]; rows: T[]; empty?: string }) {
  if (!rows.length) return <p className="empty">{empty}</p>
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{cols.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.id ?? i}>{cols.map((c) => <td key={c.key} data-label={c.label}>{c.render ? c.render(r) : String(r[c.key] ?? '—')}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export function Pager({ meta, onPage }: { meta?: { current_page: number; last_page: number }; onPage: (p: number) => void }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <div className="pager">
      <Button variant="ghost" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}>Anterior</Button>
      <span className="muted">Página {meta.current_page} de {meta.last_page}</span>
      <Button variant="ghost" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}>Siguiente</Button>
    </div>
  )
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return <div className="card stat"><span className="muted">{label}</span><strong>{value}</strong></div>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <div className="page-head"><h2>{title}</h2><Button variant="ghost" onClick={onClose}>Cerrar</Button></div>
        {children}
      </div>
    </div>
  )
}

export interface Field { name: string; label: string; type?: 'text' | 'number' | 'date' | 'datetime-local' | 'time' | 'textarea' | 'select' | 'file' | 'checkbox' | 'password' | 'email'; options?: { value: string; label: string }[]; required?: boolean; hint?: string; accept?: string }

/** Formulario genérico: valida lo básico en cliente; la validación real ocurre en el servidor y sus errores se muestran por campo. */
export function SchemaForm({ fields, submitLabel, onSubmit, initial = {}, fieldErrors = {}, busy }: {
  fields: Field[]; submitLabel: string; onSubmit: (values: Record<string, any>) => unknown; initial?: Record<string, any>; fieldErrors?: Record<string, string[]>; busy?: boolean
}) {
  const [v, setV] = useState<Record<string, any>>(initial)
  const [local, setLocal] = useState<Record<string, string>>({})
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    for (const f of fields) if (f.required && (v[f.name] === undefined || v[f.name] === '' || v[f.name] === null)) errs[f.name] = 'Campo obligatorio'
    setLocal(errs)
    if (!Object.keys(errs).length) void Promise.resolve(onSubmit(v))
  }
  return (
    <form onSubmit={submit} noValidate>
      {fields.map((f) => {
        const err = local[f.name] ?? fieldErrors[f.name]?.[0]
        const set = (val: any) => setV((p) => ({ ...p, [f.name]: val }))
        if (f.type === 'textarea') return <div className="field" key={f.name}><label>{f.label}<textarea rows={4} value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)} /></label>{err && <p className="field-error" role="alert">{err}</p>}</div>
        if (f.type === 'select') return <div className="field" key={f.name}><label>{f.label}<select value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)}><option value="">Selecciona…</option>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>{err && <p className="field-error" role="alert">{err}</p>}</div>
        if (f.type === 'checkbox') return <div className="field" key={f.name}><label className="check"><input type="checkbox" checked={!!v[f.name]} onChange={(e) => set(e.target.checked)} /> {f.label}</label></div>
        if (f.type === 'file') return <div className="field" key={f.name}><label>{f.label}<input type="file" accept={f.accept} onChange={(e) => set(e.target.files?.[0])} /></label>{f.hint && <p className="muted">{f.hint}</p>}{err && <p className="field-error" role="alert">{err}</p>}</div>
        return <TextField key={f.name} label={f.label} type={f.type ?? 'text'} value={v[f.name] ?? ''} error={err} onChange={(e) => set(f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} />
      })}
      <Button type="submit" loading={busy}>{submitLabel}</Button>
    </form>
  )
}

export function Confirm({ label, text, onYes, variant = 'ghost', disabled }: { label: string; text: string; onYes: () => void; variant?: 'ghost' | 'primary'; disabled?: boolean }) {
  return <Button variant={variant} disabled={disabled} onClick={() => { if (window.confirm(text)) onYes() }}>{label}</Button>
}

export { Card }
