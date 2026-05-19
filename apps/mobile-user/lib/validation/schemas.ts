import { z } from 'zod';

// ─── Login ────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ─── Register ─────────────────────────────────────────────────────────────────

export const registerSchema = z
  .object({
    email: z.string().email('Email inválido'),
    password: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[A-Z]/, 'Debe contener mayúscula')
      .regex(/[0-9]/, 'Debe contener número'),
    confirmPassword: z.string(),
    firstName: z.string().min(1, 'Nombre requerido').max(50),
    lastName: z.string().min(1, 'Apellido requerido').max(50),
    acceptTerms: z.literal(true, {
      message: 'Debes aceptar los términos',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

// ─── Purchase ─────────────────────────────────────────────────────────────────

export const purchaseItemSchema = z.object({
  ticketTypeId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10),
});

export type PurchaseItemInput = z.infer<typeof purchaseItemSchema>;

export const purchaseSchema = z.object({
  eventId: z.string().uuid(),
  items: z.array(purchaseItemSchema).min(1, 'Selecciona al menos una entrada'),
});

export type PurchaseInput = z.infer<typeof purchaseSchema>;
