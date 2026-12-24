import type { ReactElement } from 'react'
import { Navigate, createBrowserRouter, type RouteObject } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { ROLE_BASE, type Role } from '../config/navigation'
import { ForgotPage, MfaSetupPage, ResetPage } from '../pages/auth/RecoverPages'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import * as A from '../pages/admin/AdminPages'
import * as C from '../pages/coach/CoachPages'
import * as S from '../pages/student/StudentPages'
import AboutPage from '../pages/shared/AboutPage'
import NotFound from '../pages/shared/NotFound'
import * as X from '../pages/shared/SharedPages'
import { ProtectedRoute } from './ProtectedRoute'
import { CoachInvite } from '../pages/shared/CoachInvite'

const MAP: Record<Role, Record<string, ReactElement>> = {
  student: {
    '': <S.StudentHome />, 'explorar-coaches': <S.ExplorePage />, 'coach/:slug': <S.CoachProfilePage />, 'mis-coaches': <S.MyCoachesPage />, 'mis-rutinas': <S.MyRoutinesPage />, biblioteca: <X.LibraryPage />,
    calendario: <S.CalendarPage />, progreso: <S.ProgressPage />, membresias: <S.MembershipsPage />, pagos: <S.PaymentsPage />, mensajes: <X.ChatPage />, notificaciones: <X.NotificationsPage />,
    desafios: <X.ChallengesPage />, soporte: <X.SupportPage />, configuracion: <X.SettingsPage />,
  },
  coach: {
    '': <C.CoachHome />, 'perfil-profesional': <C.OwnProfilePage />, certificaciones: <C.CertificationsPage />, 'mis-alumnos': <C.StudentsPage />, invitar: <C.InvitePage />, 'crear-rutinas': <C.RoutinesPage />, biblioteca: <C.CoachLibraryPage />,
    videos: <C.VideosPage />, calendario: <C.CoachCalendarPage />, planes: <C.PlansPage />, finanzas: <C.FinancePage />, estadisticas: <C.CoachStatsPage />, asistente: <C.AssistantPage />, resenas: <C.ReviewsPage />,
    crm: <C.CrmPage />, mensajes: <X.ChatPage />, notificaciones: <X.NotificationsPage />, soporte: <X.SupportPage />, configuracion: <X.SettingsPage />, desafios: <X.ChallengesPage />,
  },
  admin: {
    '': <A.AdminHome />, usuarios: <A.UsersPage />, coaches: <A.CoachesAdminPage />, verificaciones: <A.CoachesAdminPage onlyPending />, certificados: <A.CertificatesPage />, membresias: <A.AdminMembershipsPage />,
    transacciones: <A.TransactionsPage />, comisiones: <A.CommissionsPage />, 'cobro-coaches': <A.CoachBillingPage />, retiros: <A.PayoutsPage />, reportes: <A.ReportsPage />, ejercicios: <A.AdminExercisesPage />, videos: <A.AdminVideosPage />,
    notificaciones: <X.NotificationsPage />, auditoria: <A.AuditPage />, configuracion: <A.AdminSettingsPage />, 'mi-cuenta': <X.SettingsPage />,
  },
}

const roleRoutes = (role: Role): RouteObject => ({
  path: ROLE_BASE[role],
  element: <ProtectedRoute role={role} />,
  children: [{
    element: <AppShell role={role} />,
    children: [
      ...Object.entries(MAP[role]).map(([path, element]) => (path === '' ? { index: true, element } : { path, element })),
      { path: 'acerca-de', element: <AboutPage /> },
    ],
  }],
})

export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/registro', element: <RegisterPage /> },
  { path: '/c/:slug', element: <CoachInvite /> },
  { path: '/recuperar', element: <ForgotPage /> },
  { path: '/restablecer', element: <ResetPage /> },
  { path: '/mfa', element: <MfaSetupPage /> },
  roleRoutes('student'),
  roleRoutes('coach'),
  roleRoutes('admin'),
  { path: '*', element: <NotFound /> },
]

export const router = createBrowserRouter(routes)
