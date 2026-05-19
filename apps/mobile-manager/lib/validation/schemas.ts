import { z } from 'zod';

// ─── Login ────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ─── Scanner Token ────────────────────────────────────────────────────────────

export const scannerTokenSchema = z.object({
  token: z
    .string()
    .min(1, 'Token requerido')
    .max(8, 'Máximo 8 caracteres')
    .regex(/^[A-Za-z0-9-]+$/, 'Solo letras, números y guiones'),
});

export type ScannerTokenInput = z.infer<typeof scannerTokenSchema>;

// ─── Create Event ─────────────────────────────────────────────────────────────

export const createEventSchema = z
  .object({
    title: z.string().min(3, 'Mínimo 3 caracteres').max(200),
    description: z.string().min(10, 'Mínimo 10 caracteres').max(5000),
    venueId: z.string().uuid('Selecciona un recinto'),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    visibility: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
    capacity: z.number().int().min(1).max(100000).optional(),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
    message: 'La fecha de fin debe ser posterior al inicio',
    path: ['endsAt'],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
