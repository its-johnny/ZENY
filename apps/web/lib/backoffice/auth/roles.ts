/**
 * Role constants and guard for the backoffice.
 * Pure module — no Apollo or React dependencies.
 */

/** Roles that are allowed to access the backoffice. */
export const ALLOWED_ROLES = ['SUPERADMIN', 'SUPPORT'] as const;
export type AllowedRole = (typeof ALLOWED_ROLES)[number];

export function isAllowedRole(role: string): role is AllowedRole {
  return (ALLOWED_ROLES as readonly string[]).includes(role);
}
