import { z } from 'zod';

// ─── User creation ────────────────────────────────────────────────────────────

export const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  username: z.string().min(3, 'Min 3 characters').max(50, 'Max 50 characters'),
  password: z
    .string()
    .min(8, 'Min 8 characters')
    .max(72, 'Max 72 characters')
    .regex(/[A-Z]/, 'Must contain uppercase letter')
    .regex(/[a-z]/, 'Must contain lowercase letter')
    .regex(/\d/, 'Must contain a digit'),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

// ─── Company creation ─────────────────────────────────────────────────────────

export const createCompanySchema = z.object({
  name: z.string().min(2, 'Min 2 characters').max(100, 'Max 100 characters'),
  contactEmail: z.string().email('Invalid email format'),
  description: z.string().max(500).optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

// ─── Event creation ───────────────────────────────────────────────────────────

export const createEventSchema = z
  .object({
    title: z.string().min(1, 'Required').max(200, 'Max 200 characters'),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    companyId: z.string().uuid('Select a company'),
    venueId: z.string().uuid('Select a venue'),
    description: z.string().optional(),
    category: z.string().optional(),
  })
  .refine((data) => new Date(data.startDate) < new Date(data.endDate), {
    message: 'Start date must be before end date',
    path: ['endDate'],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;

// ─── Ticket type creation ─────────────────────────────────────────────────────

export const createTicketTypeSchema = z
  .object({
    name: z.string().min(1).max(255),
    price: z.number().int().min(0),
    currency: z.enum(['EUR', 'USD', 'GBP']),
    quantity: z.number().int().min(1),
    saleStart: z.string().datetime().optional(),
    saleEnd: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.saleStart && data.saleEnd) {
        return new Date(data.saleStart) < new Date(data.saleEnd);
      }
      return true;
    },
    { message: 'Sale start must be before sale end', path: ['saleEnd'] },
  );

export type CreateTicketTypeInput = z.infer<typeof createTicketTypeSchema>;

// ─── Venue creation ───────────────────────────────────────────────────────────

export const createVenueSchema = z.object({
  name: z.string().min(1).max(200),
  address: z.string().min(1).max(500),
  capacity: z.number().int().min(1).max(500_000),
  layoutType: z.enum(['general_admission', 'seated', 'mixed']),
});

export type CreateVenueInput = z.infer<typeof createVenueSchema>;

// ─── Scanner token creation ───────────────────────────────────────────────────

export const createScannerTokenSchema = z
  .object({
    label: z.string().min(1).max(50),
    validFrom: z.string().datetime(),
    validUntil: z.string().datetime(),
  })
  .refine((data) => new Date(data.validFrom) < new Date(data.validUntil), {
    message: 'Valid from must be before valid until',
    path: ['validUntil'],
  });

export type CreateScannerTokenInput = z.infer<typeof createScannerTokenSchema>;

// ─── Invite manager ───────────────────────────────────────────────────────────

export const inviteManagerSchema = z.object({
  email: z.string().email('Invalid email format'),
  role: z.enum(['MANAGER', 'COMPANY_ADMIN']),
});

export type InviteManagerInput = z.infer<typeof inviteManagerSchema>;

// ─── Audit log filter ─────────────────────────────────────────────────────────

export const auditLogFilterSchema = z
  .object({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.from && data.to) {
        return new Date(data.from) <= new Date(data.to);
      }
      return true;
    },
    { message: 'Start date cannot be after end date', path: ['to'] },
  );

export type AuditLogFilterInput = z.infer<typeof auditLogFilterSchema>;
