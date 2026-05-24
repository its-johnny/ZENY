'use client';

import { useAuthStore } from '@/lib/auth/token-store';

/**
 * Hook for role-based UI gating.
 *
 * Returns `true` if the current user has the SUPERADMIN role.
 * SUPPORT users get read-only views — components use this hook to
 * conditionally render modification actions (edit, delete, role change, etc.).
 *
 * @example
 * ```tsx
 * function UserActions({ userId }: { userId: string }) {
 *   const isSuperAdmin = useIsSuperAdmin();
 *   if (!isSuperAdmin) return null;
 *   return <RoleSelector userId={userId} />;
 * }
 * ```
 *
 * Validates: Requirements 18.6, 1.8, 2.6, 4.7
 */
export function useIsSuperAdmin(): boolean {
  const user = useAuthStore((s) => s.user);
  return user?.globalRole === 'SUPERADMIN';
}
