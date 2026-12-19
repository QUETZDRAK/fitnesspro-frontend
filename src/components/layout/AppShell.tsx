import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { NAV, ROLE_BASE, ROLE_LABEL, type Role } from '../../config/navigation'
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
  const to = (slug: string) => (slug ? `${base}/${slug}` : base)
  const logout = () => { clear(); navigate('/login') }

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
          <span className="muted">{ROLE_LABEL[role]} · {user?.name}</span>
          <span style={{ display: 'flex', gap: '.5rem' }}>
            <Button variant="ghost" onClick={toggle} aria-label="Cambiar tema">
              {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            </Button>
            <Button variant="ghost" onClick={logout}>Cerrar sesión</Button>
          </span>
        </header>
        <main className="content"><Outlet /></main>
        <Footer />
      </div>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {items.slice(0, 4).map((i) => (
          <NavLink key={i.slug} to={to(i.slug)} end={i.slug === ''}>
            <Icon name={i.icon} />{i.label.split(' ')[0]}
          </NavLink>
        ))}
        <NavLink to={`${base}/acerca-de`}><Icon name="file" />Acerca de</NavLink>
      </nav>
    </div>
  )
}
