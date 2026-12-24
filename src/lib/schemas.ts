import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Ingresa tu correo').pipe(z.email('Correo no válido')),
  password: z.string().min(1, 'Ingresa tu contraseña'),
})
export type LoginForm = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Ingresa tu nombre'),
    email: z.string().trim().min(1, 'Ingresa tu correo').pipe(z.email('Correo no válido')),
    password: z
      .string()
      .min(10, 'Mínimo 10 caracteres')
      .regex(/[A-Za-z]/, 'Incluye al menos una letra')
      .regex(/\d/, 'Incluye al menos un número'),
    confirm: z.string(),
    role: z.enum(['student', 'coach']),
    birth_date: z.string().optional(),
    guardian_name: z.string().optional(),
    guardian_consent: z.boolean().optional(),
    commission_accept: z.boolean().optional(),
    accept: z.literal(true, { error: 'Debes aceptar los términos y el aviso de privacidad' }),
  })
  .refine((v) => v.role !== 'coach' || v.commission_accept === true, {
    path: ['commission_accept'],
    message: 'Para ser coach debes aceptar la comisión de FITNESS PRO',
    when: () => true,
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: 'Las contraseñas no coinciden',
    when: () => true, // evaluar aunque otros campos tengan errores
  })
export type RegisterForm = z.infer<typeof registerSchema>
