import { Role } from '@zeny/types';

export function isBackofficeRole(role: Role | null | undefined): boolean {
  if (!role) return false;
  return role === Role.SUPERADMIN || role === Role.SUPPORT;
}

export function isManagerRole(role: Role | null | undefined): boolean {
  if (!role) return false;
  return role === Role.COMPANY_ADMIN || role === Role.MANAGER;
}

export function isPlatformUserRole(role: Role | null | undefined): boolean {
  if (!role) return false;
  return Object.values(Role).includes(role);
}

export function canAccessBackoffice(user: { role: Role } | null | undefined): boolean {
  if (!user || !user.role) return false;
  return isBackofficeRole(user.role);
}

export function canAccessManagerDashboard(user: { role: Role } | null | undefined): boolean {
  if (!user || !user.role) return false;
  return isManagerRole(user.role);
}
