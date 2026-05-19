import {
  createUserSchema,
  createCompanySchema,
  createEventSchema,
  createTicketTypeSchema,
  createVenueSchema,
  createScannerTokenSchema,
  inviteManagerSchema,
  auditLogFilterSchema,
} from '@/lib/validation/schemas';

describe('Validation Schemas', () => {
  describe('createUserSchema', () => {
    it('accepts valid user input', () => {
      const result = createUserSchema.safeParse({
        email: 'test@example.com',
        username: 'johndoe',
        password: 'Password1',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const result = createUserSchema.safeParse({
        email: 'not-an-email',
        username: 'johndoe',
        password: 'Password1',
      });
      expect(result.success).toBe(false);
    });

    it('rejects short username', () => {
      const result = createUserSchema.safeParse({
        email: 'test@example.com',
        username: 'ab',
        password: 'Password1',
      });
      expect(result.success).toBe(false);
    });

    it('rejects password without uppercase', () => {
      const result = createUserSchema.safeParse({
        email: 'test@example.com',
        username: 'johndoe',
        password: 'password1',
      });
      expect(result.success).toBe(false);
    });

    it('rejects password without lowercase', () => {
      const result = createUserSchema.safeParse({
        email: 'test@example.com',
        username: 'johndoe',
        password: 'PASSWORD1',
      });
      expect(result.success).toBe(false);
    });

    it('rejects password without digit', () => {
      const result = createUserSchema.safeParse({
        email: 'test@example.com',
        username: 'johndoe',
        password: 'Passwordx',
      });
      expect(result.success).toBe(false);
    });

    it('rejects password shorter than 8 characters', () => {
      const result = createUserSchema.safeParse({
        email: 'test@example.com',
        username: 'johndoe',
        password: 'Pass1',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createCompanySchema', () => {
    it('accepts valid company input', () => {
      const result = createCompanySchema.safeParse({
        name: 'My Company',
        contactEmail: 'contact@company.com',
      });
      expect(result.success).toBe(true);
    });

    it('accepts optional fields', () => {
      const result = createCompanySchema.safeParse({
        name: 'My Company',
        contactEmail: 'contact@company.com',
        description: 'A great company',
        website: 'https://company.com',
      });
      expect(result.success).toBe(true);
    });

    it('accepts empty string for website', () => {
      const result = createCompanySchema.safeParse({
        name: 'My Company',
        contactEmail: 'contact@company.com',
        website: '',
      });
      expect(result.success).toBe(true);
    });

    it('rejects short company name', () => {
      const result = createCompanySchema.safeParse({
        name: 'A',
        contactEmail: 'contact@company.com',
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid contact email', () => {
      const result = createCompanySchema.safeParse({
        name: 'My Company',
        contactEmail: 'not-email',
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid website URL', () => {
      const result = createCompanySchema.safeParse({
        name: 'My Company',
        contactEmail: 'contact@company.com',
        website: 'not-a-url',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createEventSchema', () => {
    const validEvent = {
      title: 'Concert',
      startDate: '2025-06-01T10:00:00Z',
      endDate: '2025-06-01T22:00:00Z',
      companyId: '550e8400-e29b-41d4-a716-446655440000',
      venueId: '550e8400-e29b-41d4-a716-446655440001',
    };

    it('accepts valid event input', () => {
      const result = createEventSchema.safeParse(validEvent);
      expect(result.success).toBe(true);
    });

    it('rejects when start date is after end date', () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        startDate: '2025-06-02T10:00:00Z',
        endDate: '2025-06-01T22:00:00Z',
      });
      expect(result.success).toBe(false);
    });

    it('rejects empty title', () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        title: '',
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid companyId', () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        companyId: 'not-a-uuid',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createTicketTypeSchema', () => {
    it('accepts valid ticket type', () => {
      const result = createTicketTypeSchema.safeParse({
        name: 'VIP',
        price: 5000,
        currency: 'EUR',
        quantity: 100,
      });
      expect(result.success).toBe(true);
    });

    it('accepts optional sale dates', () => {
      const result = createTicketTypeSchema.safeParse({
        name: 'VIP',
        price: 5000,
        currency: 'EUR',
        quantity: 100,
        saleStart: '2025-05-01T00:00:00Z',
        saleEnd: '2025-06-01T00:00:00Z',
      });
      expect(result.success).toBe(true);
    });

    it('rejects when sale start is after sale end', () => {
      const result = createTicketTypeSchema.safeParse({
        name: 'VIP',
        price: 5000,
        currency: 'EUR',
        quantity: 100,
        saleStart: '2025-07-01T00:00:00Z',
        saleEnd: '2025-06-01T00:00:00Z',
      });
      expect(result.success).toBe(false);
    });

    it('rejects negative price', () => {
      const result = createTicketTypeSchema.safeParse({
        name: 'VIP',
        price: -1,
        currency: 'EUR',
        quantity: 100,
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid currency', () => {
      const result = createTicketTypeSchema.safeParse({
        name: 'VIP',
        price: 5000,
        currency: 'JPY',
        quantity: 100,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createVenueSchema', () => {
    it('accepts valid venue', () => {
      const result = createVenueSchema.safeParse({
        name: 'Main Hall',
        address: '123 Main St',
        capacity: 1000,
        layoutType: 'general_admission',
      });
      expect(result.success).toBe(true);
    });

    it('rejects capacity over 500000', () => {
      const result = createVenueSchema.safeParse({
        name: 'Main Hall',
        address: '123 Main St',
        capacity: 500001,
        layoutType: 'seated',
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid layout type', () => {
      const result = createVenueSchema.safeParse({
        name: 'Main Hall',
        address: '123 Main St',
        capacity: 1000,
        layoutType: 'invalid',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createScannerTokenSchema', () => {
    it('accepts valid scanner token', () => {
      const result = createScannerTokenSchema.safeParse({
        label: 'Entrance A',
        validFrom: '2025-06-01T08:00:00Z',
        validUntil: '2025-06-01T23:00:00Z',
      });
      expect(result.success).toBe(true);
    });

    it('rejects when validFrom is after validUntil', () => {
      const result = createScannerTokenSchema.safeParse({
        label: 'Entrance A',
        validFrom: '2025-06-02T08:00:00Z',
        validUntil: '2025-06-01T23:00:00Z',
      });
      expect(result.success).toBe(false);
    });

    it('rejects label longer than 50 characters', () => {
      const result = createScannerTokenSchema.safeParse({
        label: 'A'.repeat(51),
        validFrom: '2025-06-01T08:00:00Z',
        validUntil: '2025-06-01T23:00:00Z',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('inviteManagerSchema', () => {
    it('accepts valid invite', () => {
      const result = inviteManagerSchema.safeParse({
        email: 'manager@company.com',
        role: 'MANAGER',
      });
      expect(result.success).toBe(true);
    });

    it('accepts COMPANY_ADMIN role', () => {
      const result = inviteManagerSchema.safeParse({
        email: 'admin@company.com',
        role: 'COMPANY_ADMIN',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const result = inviteManagerSchema.safeParse({
        email: 'not-email',
        role: 'MANAGER',
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid role', () => {
      const result = inviteManagerSchema.safeParse({
        email: 'manager@company.com',
        role: 'SUPERADMIN',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('auditLogFilterSchema', () => {
    it('accepts empty filter', () => {
      const result = auditLogFilterSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('accepts valid date range', () => {
      const result = auditLogFilterSchema.safeParse({
        from: '2025-01-01T00:00:00Z',
        to: '2025-06-01T00:00:00Z',
      });
      expect(result.success).toBe(true);
    });

    it('accepts same from and to date', () => {
      const result = auditLogFilterSchema.safeParse({
        from: '2025-01-01T00:00:00Z',
        to: '2025-01-01T00:00:00Z',
      });
      expect(result.success).toBe(true);
    });

    it('rejects when from is after to', () => {
      const result = auditLogFilterSchema.safeParse({
        from: '2025-06-01T00:00:00Z',
        to: '2025-01-01T00:00:00Z',
      });
      expect(result.success).toBe(false);
    });
  });
});
