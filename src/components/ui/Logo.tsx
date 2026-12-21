// Logotipo oficial de FITNESS PRO (independiente del de QUETZDRAK).
// compact: ícono + texto (encabezados). full: logotipo completo (pantallas de acceso).
export function Logo({ size = 36, variant = 'compact' }: { size?: number; variant?: 'compact' | 'full' }) {
  if (variant === 'full') {
    return (
      <span className="logo logo-full" aria-label="FITNESS PRO">
        <img src="/brand/fitnesspro-logo.png" alt="FITNESS PRO" width={900} height={622} decoding="async" />
      </span>
    )
  }
  return (
    <span className="logo" aria-label="FITNESS PRO">
      <img className="logo-icon" src="/brand/fitnesspro-icon.png" alt="" width={size} height={size} decoding="async" />
      <span>FITNESS <span className="logo-pro">PRO</span></span>
    </span>
  )
}
