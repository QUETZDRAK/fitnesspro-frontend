import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { NAV, PRIMARY, ROLE_BASE, ROLE_LABEL, type Role } from '../../config/navigation'
import { useAuth } from '../../stores/auth'
import { useTheme } from '../../stores/theme'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Logo } from '../ui/Logo'
import { Footer } from './Footer'

export function AppShell({ role }: { role: Role }) {
  const items = NAV[role]
  const base = ROLE_BASE[role]
  const { user, clear } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [more, setMore] = useState(false)
  const to = (slug: string) => (slug ? `${base}/${slug}` : base)
  const logout = () => { clear(); navigate('/login') }
  useEffect(() => { setMore(false) }, [pathname])
  const primary = PRIMARY[role].map((p) => ({ ...items.find((i) => i.slug === p.slug)!, short: p.short }))

  return (
    <div className="shell">
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Navegación principal">
          {items.map((i) => (
            <NavLink key={i.slug} to={to(i.slug)} end={i.slug === ''} className="nav-link">
              <Icon name={i.icon} /> {i.label}
            </NavLink>
          ))}
          <NavLink to={`${base}/acerca-de`} className="nav-link"><Icon name="file" /> Acerca de</NavLink>
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="topbar-id"><span className="topbar-logo"><Logo size={30} /></span><span className="muted">{ROLE_LABEL[role]} · {user?.name}</span></span>
          <span className="topbar-actions">
            <Button variant="ghost" onClick={toggle} aria-label="Cambiar tema">
              {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            </Button>
            <Button variant="ghost" onClick={logout}>Cerrar sesión</Button>
          </span>
        </header>
        <main className="content"><Outlet /></main>
        <Footer />
      </div>
      {more && <>
        <div className="sheet-back" onClick={() => setMore(false)} aria-hidden="true" />
        <div className="sheet" role="dialog" aria-label="Todas las secciones">
          <nav aria-label="Todas las secciones">
            {items.map((i) => (
              <NavLink key={i.slug} to={to(i.slug)} end={i.slug === ''} className="nav-link"><Icon name={i.icon} /> {i.label}</NavLink>
            ))}
            <NavLink to={`${base}/acerca-de`} className="nav-link"><Icon name="file" /> Acerca de</NavLink>
          </nav>
          <div className="sheet-actions">
            <Button variant="ghost" onClick={toggle}>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</Button>
            <Button variant="ghost" onClick={logout}>Cerrar sesión</Button>
          </div>
        </div>
      </>}
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {primary.map((i) => (
          <NavLink key={i.slug} to={to(i.slug)} end={i.slug === ''}>
            <Icon name={i.icon} />{i.short}
          </NavLink>
        ))}
        <button type="button" className={more ? 'active' : ''} aria-expanded={more} onClick={() => setMore((m) => !m)}><Icon name="list" />Más</button>
      </nav>
    </div>
  )
}
