export type Role = 'student' | 'coach' | 'admin'
export type IconName =
  | 'home' | 'search' | 'users' | 'dumbbell' | 'book' | 'video' | 'calendar' | 'chart'
  | 'card' | 'chat' | 'bell' | 'settings' | 'shield' | 'file' | 'trophy' | 'wallet' | 'flag' | 'list'

export interface NavItem { slug: string; label: string; icon: IconName }

export const ROLE_BASE: Record<Role, string> = { student: '/alumno', coach: '/coach', admin: '/admin' }
export const ROLE_LABEL: Record<Role, string> = { student: 'Alumno', coach: 'Coach', admin: 'Administrador' }

// Pantallas según la especificación; "phase" indica en qué fase se implementa cada módulo.
export const NAV: Record<Role, NavItem[]> = {
  student: [
    { slug: '', label: 'Inicio', icon: 'home' },
    { slug: 'explorar-coaches', label: 'Explorar coaches', icon: 'search' },
    { slug: 'mis-coaches', label: 'Mis coaches', icon: 'users' },
    { slug: 'mis-rutinas', label: 'Mis rutinas', icon: 'dumbbell' },
    { slug: 'biblioteca', label: 'Biblioteca', icon: 'book' },
    { slug: 'calendario', label: 'Calendario', icon: 'calendar' },
    { slug: 'progreso', label: 'Progreso', icon: 'chart' },
    { slug: 'membresias', label: 'Membresías', icon: 'card' },
    { slug: 'pagos', label: 'Pagos', icon: 'wallet' },
    { slug: 'mensajes', label: 'Mensajes', icon: 'chat' },
    { slug: 'notificaciones', label: 'Notificaciones', icon: 'bell' },
    { slug: 'desafios', label: 'Desafíos', icon: 'trophy' },
    { slug: 'soporte', label: 'Soporte', icon: 'flag' },
    { slug: 'configuracion', label: 'Configuración', icon: 'settings' },
  ],
  coach: [
    { slug: '', label: 'Dashboard', icon: 'home' },
    { slug: 'perfil-profesional', label: 'Perfil profesional', icon: 'users' },
    { slug: 'certificaciones', label: 'Certificaciones', icon: 'shield' },
    { slug: 'mis-alumnos', label: 'Mis alumnos', icon: 'users' },
    { slug: 'crear-rutinas', label: 'Crear rutinas', icon: 'dumbbell' },
    { slug: 'biblioteca', label: 'Biblioteca', icon: 'book' },
    { slug: 'videos', label: 'Videos', icon: 'video' },
    { slug: 'calendario', label: 'Calendario', icon: 'calendar' },
    { slug: 'planes', label: 'Planes', icon: 'card' },
    { slug: 'finanzas', label: 'Finanzas', icon: 'wallet' },
    { slug: 'estadisticas', label: 'Estadísticas', icon: 'chart' },
    { slug: 'asistente', label: 'Asistente', icon: 'list' },
    { slug: 'resenas', label: 'Reseñas', icon: 'trophy' },
    { slug: 'crm', label: 'CRM', icon: 'list' },
    { slug: 'mensajes', label: 'Mensajes', icon: 'chat' },
    { slug: 'notificaciones', label: 'Notificaciones', icon: 'bell' },
    { slug: 'soporte', label: 'Soporte', icon: 'flag' },
    { slug: 'configuracion', label: 'Configuración', icon: 'settings' },
  ],
  admin: [
    { slug: '', label: 'Dashboard', icon: 'home' },
    { slug: 'usuarios', label: 'Usuarios', icon: 'users' },
    { slug: 'coaches', label: 'Coaches', icon: 'users' },
    { slug: 'verificaciones', label: 'Verificaciones', icon: 'shield' },
    { slug: 'certificados', label: 'Certificados', icon: 'file' },
    { slug: 'membresias', label: 'Membresías', icon: 'card' },
    { slug: 'transacciones', label: 'Transacciones', icon: 'wallet' },
    { slug: 'comisiones', label: 'Comisiones', icon: 'chart' },
    { slug: 'retiros', label: 'Retiros', icon: 'wallet' },
    { slug: 'reportes', label: 'Reportes', icon: 'flag' },
    { slug: 'ejercicios', label: 'Ejercicios', icon: 'dumbbell' },
    { slug: 'videos', label: 'Videos', icon: 'video' },
    { slug: 'notificaciones', label: 'Notificaciones', icon: 'bell' },
    { slug: 'auditoria', label: 'Auditoría', icon: 'list' },
    { slug: 'configuracion', label: 'Configuración', icon: 'settings' },
    { slug: 'mi-cuenta', label: 'Mi cuenta', icon: 'users' },
  ],
}
