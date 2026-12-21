import type { ReactNode } from 'react'
import { CORPORATE } from '../../config/corporate'
import { Logo } from '../ui/Logo'
import { Footer } from './Footer'

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="card">
          <Logo variant="full" />
          <h1>{title}</h1>
          {children}
        </div>
        <p className="auth-powered">{CORPORATE.poweredBy}</p>
        <Footer />
      </div>
    </div>
  )
}
