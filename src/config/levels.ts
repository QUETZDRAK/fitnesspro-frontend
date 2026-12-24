// Niveles de los planes: se muestran de principiante hacia adelante.
export const LEVELS = [
  { value: 'beginner', label: 'Principiante' },
  { value: 'intermediate', label: 'Intermedio' },
  { value: 'advanced', label: 'Avanzado' },
] as const
export const levelLabel = (v?: string) => LEVELS.find((l) => l.value === v)?.label ?? 'Principiante'
export const levelOrder = (v?: string) => { const i = LEVELS.findIndex((l) => l.value === v); return i < 0 ? 0 : i }
