import { CORPORATE } from '../../config/corporate'

// Único componente de pie de página: aparece en toda la plataforma (escritorio y móvil).
export function Footer() {
  return (
    <footer className="site-footer">
      <small>{CORPORATE.copyright}</small>
    </footer>
  )
}
