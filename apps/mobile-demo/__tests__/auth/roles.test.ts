import { describe, expect, it } from '@jest/globals';
import { canUseManagerMode } from '../../lib/auth/roles';

describe('canUseManagerMode', () => {
  it('allows company-scoped manager roles', () => {
    expect(canUseManagerMode({ companyRoles: [{ role: 'MANAGER' }] })).toBe(true);
    expect(canUseManagerMode({ companyRoles: [{ role: 'COMPANY_ADMIN' }] })).toBe(true);
  });

  it('does not unlock manager mode from a regular global user role', () => {
    expect(canUseManagerMode({ globalRole: 'USER', companyRoles: [] })).toBe(false);
  });
});
