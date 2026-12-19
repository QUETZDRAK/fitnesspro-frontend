import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Footer } from '../components/layout/Footer'
import { CORPORATE } from '../config/corporate'
import { NAV } from '../config/navigation'
import { contrast } from '../lib/contrast'
import { routes } from '../routes/router'
import { useAuth } from '../stores/auth'
import { useTheme } from '../stores/theme'

const COPYRIGHT = '© 2026 QUETZDRAK. Todos los derechos reservados.'
const renderAt = (path: string) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
const asUser = (role: 'student' | 'coach' | 'admin') =>
  useAuth.getState().setSession({ id: 1, email: 'a@b.co', name: 'Ana Pérez', role }, 'tok')

afterEach(() => vi.unstubAllGlobals())

describe('identidad corporativa', () => {
  it('el footer muestra el copyright exacto', () => {
    render(<Footer />)
    expect(screen.getByText(COPYRIGHT)).toBeInTheDocument()
    expect(CORPORATE.copyright).toBe(COPYRIGHT)
  })
  it('inicio de sesión: leyenda de desarrollo y copyright', () => {
    renderAt('/login')
    expect(screen.getByText('Una plataforma desarrollada por QUETZDRAK.')).toBeInTheDocument()
    expect(screen.getByText(COPYRIGHT)).toBeInTheDocument()
  })
  it('registro: leyenda de desarrollo y copyright', () => {
    renderAt('/registro')
    expect(screen.getByText('Una plataforma desarrollada por QUETZDRAK.')).toBeInTheDocument()
    expect(screen.getByText(COPYRIGHT)).toBeInTheDocument()
  })
  it.each(['student', 'coach', 'admin'] as const)('Acerca de (%s) con atribución completa y footer', (role) => {
    asUser(role)
    renderAt(`/${{ student: 'alumno', coach: 'coach', admin: 'admin' }[role]}/acerca-de`)
    expect(screen.getByText('Desarrollado por QUETZDRAK.')).toBeInTheDocument()
    expect(screen.getByText('Todos los derechos reservados.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'https://www.quetzdrak.com' })).toHaveAttribute('href', 'https://www.quetzdrak.com')
    expect(screen.getByText(COPYRIGHT)).toBeInTheDocument()
  })
})

describe('protección de rutas', () => {
  it('sin sesión redirige a /login', () => {
    renderAt('/alumno')
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })
  it('un alumno no entra al panel de administrador', () => {
    asUser('student')
    renderAt('/admin/usuarios')
    expect(screen.getByRole('heading', { name: /Hola, Ana/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Auditoría/ })).not.toBeInTheDocument()
  })
  it('un coach ve su menú completo', () => {
    asUser('coach')
    renderAt('/coach')
    for (const item of NAV.coach) expect(screen.getAllByRole('link', { name: new RegExp(item.label.split(' ')[0]) }).length).toBeGreaterThan(0)
  })
  it('las pantallas consultan la API real con el token y no muestran datos inventados', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ data: [], current_page: 1, last_page: 1 }) }); vi.stubGlobal('fetch', f)
    asUser('admin')
    renderAt('/admin/retiros')
    expect(await screen.findByText('Sin solicitudes.')).toBeInTheDocument()
    const [url, init] = f.mock.calls[0]
    expect(String(url)).toContain('/admin/payouts')
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer tok' })
  })
  it('un alumno no ve pantallas de coach ni de administrador', () => {
    asUser('student')
    renderAt('/coach/finanzas')
    expect(screen.queryByText('Solicitar retiro')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Hola, Ana/ })).toBeInTheDocument()
  })
  it('explorar coaches arma filtros hacia el marketplace y muestra estado vacío', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ data: [], current_page: 1, last_page: 1 }) }); vi.stubGlobal('fetch', f)
    asUser('student')
    renderAt('/alumno/explorar-coaches')
    await userEvent.type(screen.getByLabelText('Nombre'), 'ana')
    await waitFor(() => expect(f.mock.calls.some(([u]) => String(u).includes('/marketplace/coaches?') && String(u).includes('q=ana'))).toBe(true))
    expect(await screen.findByText(/No hay coaches con esos filtros/)).toBeInTheDocument()
  })
  it('el coach ve el formulario de certificados y lista vacía sin inventar documentos', async () => {
    asUser('coach')
    renderAt('/coach/certificaciones')
    expect(await screen.findByText('Aún no subes certificaciones.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar a revisión' })).toBeInTheDocument()
  })
  it('el formulario de certificados exige los campos obligatorios antes de enviar', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ data: [] }) }); vi.stubGlobal('fetch', f)
    asUser('coach')
    renderAt('/coach/certificaciones')
    await screen.findByText('Aún no subes certificaciones.')
    const before = f.mock.calls.length
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a revisión' }))
    expect((await screen.findAllByText('Campo obligatorio')).length).toBeGreaterThan(3)
    expect(f.mock.calls.length).toBe(before)
  })
})

describe('inicio de sesión', () => {
  it('valida el formulario sin llamar al servidor', async () => {
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock)
    renderAt('/login')
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'no-es-correo')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Correo no válido')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu contraseña')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('inicia sesión y redirige según el rol', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (url: string) => ({
      ok: true, status: 200,
      json: async () => (String(url).includes('/auth/login') ? { data: { token: 't', user: { id: 7, email: 'c@x.co', name: 'Carlos Ruiz', role: 'coach' }, mfa_setup_required: false } } : { data: [] }),
    })))
    renderAt('/login')
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'c@x.co')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('heading', { name: /Hola, Carlos/ })).toBeInTheDocument()
    expect(useAuth.getState().user?.role).toBe('coach')
    expect(JSON.parse(sessionStorage.getItem('fp-session')!).token).toBe('t')
  })
  it('muestra el error del servidor (credenciales inválidas)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 422, json: async () => ({ message: 'Credenciales incorrectas.' }) }))
    renderAt('/login')
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'c@x.co')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales incorrectas.')
    expect(useAuth.getState().user).toBeNull()
  })
  it('pide el código MFA cuando el servidor lo exige', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ message: 'Ingresa tu código de verificación.', mfa_required: true }) }))
    renderAt('/login')
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'a@x.co')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByLabelText(/Código de verificación/)).toBeInTheDocument()
  })
  it('maneja servidor inaccesible con mensaje claro', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fail')))
    renderAt('/login')
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'c@x.co')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText(/No se pudo conectar/)).toBeInTheDocument()
  })
  it('un 401 con sesión activa la cierra', async () => {
    asUser('student')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ message: 'No autenticado.' }) }))
    const { api } = await import('../lib/api')
    await expect(api('/progress')).rejects.toThrow('No autenticado.')
    await waitFor(() => expect(useAuth.getState().user).toBeNull())
  })
})

describe('registro', () => {
  it('exige contraseña robusta, coincidencia y consentimiento', async () => {
    renderAt('/registro')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Ana')
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@x.co')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'corta')
    await userEvent.type(screen.getByLabelText('Confirmar contraseña'), 'otra')
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(await screen.findByText('Mínimo 10 caracteres')).toBeInTheDocument()
    expect(screen.getByText('Las contraseñas no coinciden')).toBeInTheDocument()
    expect(screen.getByText(/Debes aceptar los términos/)).toBeInTheDocument()
  })
})

describe('tema y paleta', () => {
  it('modo oscuro por defecto y alternable', () => {
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    useTheme.getState().toggle()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    useTheme.getState().toggle()
  })
  it('texto sobre fondos cumple contraste WCAG AA (≥ 4.5)', () => {
    const pairs: [string, string][] = [
      ['#FFFFFF', '#0B0B10'], ['#D1D5DB', '#0B0B10'], ['#85838F', '#0B0B10'],
      ['#FFFFFF', '#191820'], ['#D1D5DB', '#191820'], ['#85838F', '#191820'],
      ['#B794FF', '#191820'], ['#FFFFFF', '#6D28FF'],
      ['#111116', '#FFFFFF'], ['#6B6977', '#FFFFFF'], ['#5B1FD1', '#FFFFFF'],
    ]
    for (const [fg, bg] of pairs) expect(contrast(fg, bg), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
  })
})
