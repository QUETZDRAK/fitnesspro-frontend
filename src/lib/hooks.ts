import { useCallback, useEffect, useState } from 'react'
import { ApiError, api } from './api'

export function useFetch<T = any>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!path)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!path) return
    const ctl = new AbortController()
    setLoading(true)
    api<T>(path, { signal: ctl.signal })
      .then((d) => { setData(d); setError(null) })
      .catch((e) => { if (e.name !== 'AbortError') setError(e instanceof ApiError ? e.message : 'Error inesperado') })
      .finally(() => setLoading(false))
    return () => ctl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick, ...deps])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { data, error, loading, reload }
}

/** Ejecuta una acción de escritura con estado de carga y mensaje de error/éxito. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const run = useCallback(async <T,>(fn: () => Promise<T>, okText?: string): Promise<T | null> => {
    setBusy(true); setMsg(null)
    try { const r = await fn(); if (okText) setMsg({ ok: true, text: okText }); return r }
    catch (e) { setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Error inesperado' }); return null }
    finally { setBusy(false) }
  }, [])
  return { busy, msg, run, clear: () => setMsg(null) }
}
