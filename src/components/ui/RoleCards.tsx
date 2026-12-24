// Elección explícita del tipo de cuenta: alumno (gratis) o coach (paga comisión sobre sus ventas).
export function RoleCards({ value, onChange }: { value: 'student' | 'coach'; onChange: (v: 'student' | 'coach') => void }) {
  const opts = [
    { v: 'student' as const, t: 'Soy alumno', d: 'Quiero entrenar con un coach. Crear tu cuenta es gratis: solo pagas el plan del coach que elijas.' },
    { v: 'coach' as const, t: 'Soy coach', d: 'Quiero tener alumnos. Tú fijas tus precios; FITNESS PRO retiene una comisión de cada pago y te deposita el resto. Revisamos tu perfil antes de publicarlo.' },
  ]
  return (
    <fieldset className="role-cards"><legend>¿Cómo vas a usar FITNESS PRO?</legend>
      {opts.map((o) => (
        <label key={o.v} className={`role-card${value === o.v ? ' on' : ''}`}>
          <input type="radio" name="role-choice" checked={value === o.v} onChange={() => onChange(o.v)} />
          <strong>{o.t}</strong><span>{o.d}</span>
        </label>
      ))}
    </fieldset>
  )
}
