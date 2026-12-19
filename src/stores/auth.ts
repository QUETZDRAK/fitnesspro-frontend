import { create } from 'zustand'
import type { Role } from '../config/navigation'

export interface SessionUser { id: number; email: string; name: string; role: Role; permissions?: string[]; mfa_enabled?: boolean }
interface AuthState {
  user: SessionUser | null
  token: string | null
  mfaSetupOnly: boolean
  setSession: (user: SessionUser, token: string, mfaSetupOnly?: boolean) => void
  clear: () => void
}

// Sesión en sessionStorage: sobrevive a recargas y se borra al cerrar la pestaña (no queda en disco).
// Compromiso consciente: el token es legible por JS; se mitiga con CSP, expiración de 30 días y revocación por dispositivo.
const KEY = 'fp-session'
function load(): Pick<AuthState, 'user' | 'token' | 'mfaSetupOnly'> {
  try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s?.token && s?.user) return s } catch { /* ignorar */ }
  return { user: null, token: null, mfaSetupOnly: false }
}
const save = (s: object | null) => { try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY) } catch { /* modo privado */ } }

export const useAuth = create<AuthState>((set) => ({
  ...load(),
  setSession: (user, token, mfaSetupOnly = false) => { save({ user, token, mfaSetupOnly }); set({ user, token, mfaSetupOnly }) },
  clear: () => { save(null); set({ user: null, token: null, mfaSetupOnly: false }) },
}))
