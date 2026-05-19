import { renderHook, act } from '@testing-library/react';
import { useIsSuperAdmin } from '@/lib/hooks/use-is-super-admin';
import { useAuthStore } from '@/lib/auth/token-store';

describe('useIsSuperAdmin', () => {
  beforeEach(() => {
    act(() => {
      useAuthStore.getState().clearAuth();
    });
  });

  it('returns true when user has SUPERADMIN role', () => {
    act(() => {
      useAuthStore.getState().setAuth('token', {
        id: '1',
        email: 'admin@test.com',
        username: 'admin',
        globalRole: 'SUPERADMIN',
      });
    });

    const { result } = renderHook(() => useIsSuperAdmin());
    expect(result.current).toBe(true);
  });

  it('returns false when user has SUPPORT role', () => {
    act(() => {
      useAuthStore.getState().setAuth('token', {
        id: '2',
        email: 'support@test.com',
        username: 'support',
        globalRole: 'SUPPORT',
      });
    });

    const { result } = renderHook(() => useIsSuperAdmin());
    expect(result.current).toBe(false);
  });

  it('returns false when user has USER role', () => {
    act(() => {
      useAuthStore.getState().setAuth('token', {
        id: '3',
        email: 'user@test.com',
        username: 'user',
        globalRole: 'USER',
      });
    });

    const { result } = renderHook(() => useIsSuperAdmin());
    expect(result.current).toBe(false);
  });

  it('returns false when user has MANAGER role', () => {
    act(() => {
      useAuthStore.getState().setAuth('token', {
        id: '4',
        email: 'manager@test.com',
        username: 'manager',
        globalRole: 'MANAGER',
      });
    });

    const { result } = renderHook(() => useIsSuperAdmin());
    expect(result.current).toBe(false);
  });

  it('returns false when no user is logged in', () => {
    const { result } = renderHook(() => useIsSuperAdmin());
    expect(result.current).toBe(false);
  });
});
