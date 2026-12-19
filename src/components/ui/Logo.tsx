// Logotipo propio de FITNESS PRO (independiente del de QUETZDRAK).
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="logo" aria-label="FITNESS PRO">
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="fp-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6D28FF" />
            <stop offset="1" stopColor="#C026D3" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="12" fill="url(#fp-g)" />
        <path d="M27 7 13 27h9l-2 14 15-21h-9z" fill="#fff" />
      </svg>
      <span>FITNESS <span className="logo-pro">PRO</span></span>
    </span>
  )
}
