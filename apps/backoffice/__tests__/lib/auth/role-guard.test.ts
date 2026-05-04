import { isAllowedRole, ALLOWED_ROLES } from '@/lib/auth/roles';

describe('isAllowedRole', () => {
  it('returns true for SUPERADMIN', () => {
    expect(isAllowedRole('SUPERADMIN')).toBe(true);
  });

  it('returns true for SUPPORT', () => {
    expect(isAllowedRole('SUPPORT')).toBe(true);
  });

  it('returns false for USER', () => {
    expect(isAllowedRole('USER')).toBe(false);
  });

  it('returns false for COMPANY_ADMIN', () => {
    expect(isAllowedRole('COMPANY_ADMIN')).toBe(false);
  });

  it('returns false for MANAGER', () => {
    expect(isAllowedRole('MANAGER')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isAllowedRole('')).toBe(false);
  });

  it('returns false for unknown role', () => {
    expect(isAllowedRole('UNKNOWN_ROLE')).toBe(false);
  });

  it('ALLOWED_ROLES contains exactly SUPERADMIN and SUPPORT', () => {
    expect(ALLOWED_ROLES).toHaveLength(2);
    expect(ALLOWED_ROLES).toContain('SUPERADMIN');
    expect(ALLOWED_ROLES).toContain('SUPPORT');
  });
});
