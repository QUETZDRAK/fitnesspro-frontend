import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { useAuth } from '../stores/auth'

// Por defecto el backend responde vacío (cada prueba puede sustituirlo).
beforeEach(() => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ data: [] }) })) })
afterEach(() => {
  cleanup()
  useAuth.getState().clear()
})
