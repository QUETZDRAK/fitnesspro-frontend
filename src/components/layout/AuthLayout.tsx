import type { ReactNode } from 'react'
import { CORPORATE } from '../../config/corporate'
import { Logo } from '../ui/Logo'
import { Footer } from './Footer'

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-wrap">
      <section className="auth-brand" aria-label="FITNESS PRO">
        <Logo variant="full" />
        <p className="auth-tag">Entrena con método.<br /><span>Mide lo que importa.</span></p>
        <ul className="auth-points">
          <li>Encuentra coaches certificados</li>
          <li>Contrata planes y membresías</li>
          <li>Entrena con seguimiento real</li>
        </ul>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="card">
            <h1>{title}</h1>
            {children}
          </div>
          <p className="auth-powered">{CORPORATE.poweredBy}</p>
          <Footer />
        </div>
      </section>
    </div>
  )
}
