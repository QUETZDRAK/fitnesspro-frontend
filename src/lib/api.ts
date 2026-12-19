// Cliente REST. La autorización real siempre se valida en el backend.
import { useAuth } from '../stores/auth'

export const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api'

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string[]>
  data: Record<string, unknown>
  constructor(message: string, status: number, fieldErrors: Record<string, string[]> = {}, data: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
    this.data = data
  }
}

interface Options { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal; headers?: Record<string, string> }

export async function api<T = unknown>(path: string, { method = 'GET', body, signal, headers = {} }: Options = {}): Promise<T> {
  const token = useAuth.getState().token
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Inténtalo de nuevo en unos minutos.', 0)
  }

  if (res.status === 401 && token) useAuth.getState().clear() // sesión revocada o expirada
  if (res.status === 204) return undefined as T

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const first = data?.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : undefined
    throw new ApiError(
      (data && typeof data.message === 'string' && data.message) || first || 'Ocurrió un error inesperado.',
      res.status,
      data?.errors ?? {},
      data ?? {},
    )
  }
  return data as T
}

/** Descarga un archivo protegido (con Authorization) y lo ofrece al navegador. */
export async function download(path: string, filename: string) {
  const token = useAuth.getState().token
  const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new ApiError('No se pudo descargar el archivo.', res.status)
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export const money = (cents: number | null | undefined, cur = 'MXN') =>
  cents == null ? '—' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: cur }).format(cents / 100)
export const fdate = (s?: string | null) => (s ? new Date(s).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: s.length > 10 ? 'short' : undefined }) : '—')
