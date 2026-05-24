import { Role } from '@zeny/types';
import { canAccessBackoffice } from './roles';

export function getDefaultPostLoginPath(user: { role: Role } | null | undefined): string {
  if (!user || !user.role) {
    return '/dashboard';
  }

  if (user.role === Role.SUPERADMIN || user.role === Role.SUPPORT) {
    return '/backoffice/dashboard';
  }

  return '/dashboard';
}

export function resolveSafePostLoginPath(
  user: { role: Role } | null | undefined,
  nextPath: string | null | undefined
): string {
  const defaultPath = getDefaultPostLoginPath(user);

  if (!nextPath) {
    return defaultPath;
  }

  // Prevent open redirect vulnerabilities by ensuring nextPath starts with a single '/' and not '//'
  if (!nextPath.startsWith('/') || nextPath.startsWith('//')) {
    return defaultPath;
  }

  // Route guarding for backoffice path namespace
  if (nextPath.startsWith('/backoffice')) {
    if (canAccessBackoffice(user)) {
      return nextPath;
    }
    return '/backoffice/unauthorized';
  }

  return nextPath;
}
