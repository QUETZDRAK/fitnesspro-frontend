import { create } from 'zustand'

export type Theme = 'dark' | 'light'
const KEY = 'fp-theme'

function initial(): Theme {
  try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark' } catch { return 'dark' }
}
function apply(t: Theme) { document.documentElement.setAttribute('data-theme', t) }

export const useTheme = create<{ theme: Theme; toggle: () => void }>((set, get) => ({
  theme: initial(),
  toggle: () => {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem(KEY, next) } catch { /* modo privado */ }
    apply(next)
    set({ theme: next })
  },
}))
apply(useTheme.getState().theme) // oscuro por defecto
