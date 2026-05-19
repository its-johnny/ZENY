/**
 * Unit tests for the manager auth store.
 * Uses explicit @jest/globals imports — no implicit globals needed.
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';

// Mock Apollo client before importing the store
jest.mock('@/lib/apollo/client', () => ({
  apolloClient: {
    query: jest.fn(),
    mutate: jest.fn(),
    resetStore: jest.fn().mockResolvedValue(undefined as never),
  },
}));

jest.mock('expo-secure-store');

import { useAuthStore } from '../../lib/auth/token-store';
import { apolloClient } from '../../lib/apollo/client';

type AnyFn = (...args: any[]) => any;

const mockSetItem = (jest.fn() as jest.MockedFunction<AnyFn>).mockResolvedValue(undefined);
const mockDeleteItem = (jest.fn() as jest.MockedFunction<AnyFn>).mockResolvedValue(undefined);
const mockGetItem = (jest.fn() as jest.MockedFunction<AnyFn>).mockResolvedValue(null);

(SecureStore as unknown as Record<string, unknown>).setItemAsync = mockSetItem;
(SecureStore as unknown as Record<string, unknown>).deleteItemAsync = mockDeleteItem;
(SecureStore as unknown as Record<string, unknown>).getItemAsync = mockGetItem;

const mockQuery = apolloClient.query as jest.MockedFunction<AnyFn>;
const mockMutate = apolloClient.mutate as jest.MockedFunction<AnyFn>;

describe('useAuthStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      isLoading: true,
      isHydrated: false,
    });
  });

  it('setTokens persists tokens to SecureStore and updates state', async () => {
    await useAuthStore.getState().setTokens('access-abc', 'refresh-xyz');

    expect(mockSetItem).toHaveBeenCalledWith('zeny_manager_access_token', 'access-abc');
    expect(mockSetItem).toHaveBeenCalledWith('zeny_manager_refresh_token', 'refresh-xyz');

    const { accessToken, refreshToken, isAuthenticated } = useAuthStore.getState();
    expect(accessToken).toBe('access-abc');
    expect(refreshToken).toBe('refresh-xyz');
    expect(isAuthenticated).toBe(true);
  });

  it('clearTokens removes tokens from SecureStore and clears state', async () => {
    useAuthStore.setState({ accessToken: 'access-abc', refreshToken: 'refresh-xyz', isAuthenticated: true });

    await useAuthStore.getState().clearTokens();

    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_manager_access_token');
    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_manager_refresh_token');

    const { accessToken, refreshToken, isAuthenticated } = useAuthStore.getState();
    expect(accessToken).toBeNull();
    expect(refreshToken).toBeNull();
    expect(isAuthenticated).toBe(false);
  });

  it('hydrate sets user and isAuthenticated when token is valid', async () => {
    mockGetItem
      .mockResolvedValueOnce('stored-access')
      .mockResolvedValueOnce('stored-refresh');

    mockQuery.mockResolvedValueOnce({
      data: {
        currentUser: {
          id: '1',
          email: 'manager@test.com',
          username: 'manager1',
          globalRole: 'manager',
          companyRoles: [{ role: 'admin', company: { id: 'c1', name: 'Test Co' } }],
        },
      },
    });

    await useAuthStore.getState().hydrate();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('stored-access');
    expect(state.user?.email).toBe('manager@test.com');
    expect(state.isAuthenticated).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(state.isHydrated).toBe(true);
  });

  it('hydrate clears state when no tokens stored', async () => {
    mockGetItem.mockResolvedValue(null);

    await useAuthStore.getState().hydrate();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isLoading).toBe(false);
    expect(state.isHydrated).toBe(true);
  });

  it('hydrate attempts refresh when currentUser query fails', async () => {
    mockGetItem
      .mockResolvedValueOnce('stored-access')
      .mockResolvedValueOnce('stored-refresh');

    // First query fails (expired token)
    mockQuery.mockRejectedValueOnce(new Error('UNAUTHENTICATED'));

    // Refresh succeeds
    mockMutate.mockResolvedValueOnce({
      data: { refreshToken: { accessToken: 'new-access', refreshToken: 'new-refresh' } },
    });

    // Retry query succeeds
    mockQuery.mockResolvedValueOnce({
      data: {
        currentUser: {
          id: '1',
          email: 'manager@test.com',
          username: 'manager1',
          globalRole: 'manager',
          companyRoles: [],
        },
      },
    });

    await useAuthStore.getState().hydrate();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('new-access');
    expect(state.isAuthenticated).toBe(true);
    expect(state.isHydrated).toBe(true);
  });

  it('login stores tokens and user from mutation response', async () => {
    mockMutate.mockResolvedValueOnce({
      data: {
        login: {
          accessToken: 'login-access',
          refreshToken: 'login-refresh',
          user: {
            id: '1',
            email: 'manager@test.com',
            username: 'manager1',
            globalRole: 'manager',
            companyRoles: [{ role: 'admin', companyId: 'c1', company: { id: 'c1', name: 'Test Co' } }],
          },
        },
      },
    });

    await useAuthStore.getState().login('manager@test.com', 'password123');

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('login-access');
    expect(state.refreshToken).toBe('login-refresh');
    expect(state.user?.email).toBe('manager@test.com');
    expect(state.isAuthenticated).toBe(true);
    expect(mockSetItem).toHaveBeenCalledWith('zeny_manager_access_token', 'login-access');
    expect(mockSetItem).toHaveBeenCalledWith('zeny_manager_refresh_token', 'login-refresh');
  });

  it('logout clears tokens, user, and resets Apollo cache', async () => {
    useAuthStore.setState({
      accessToken: 'access',
      refreshToken: 'refresh',
      user: { id: '1', email: 'manager@test.com', username: 'manager1', globalRole: 'manager' },
      isAuthenticated: true,
    });

    await useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_manager_access_token');
    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_manager_refresh_token');
    expect(apolloClient.resetStore).toHaveBeenCalled();
  });

  it('refreshTokens returns true on success and updates tokens', async () => {
    useAuthStore.setState({ refreshToken: 'old-refresh' });

    mockMutate.mockResolvedValueOnce({
      data: { refreshToken: { accessToken: 'new-access', refreshToken: 'new-refresh' } },
    });

    const result = await useAuthStore.getState().refreshTokens();

    expect(result).toBe(true);
    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('new-access');
    expect(state.refreshToken).toBe('new-refresh');
  });

  it('refreshTokens returns false and clears state on failure', async () => {
    useAuthStore.setState({ refreshToken: 'old-refresh' });

    mockMutate.mockRejectedValueOnce(new Error('Token expired'));

    const result = await useAuthStore.getState().refreshTokens();

    expect(result).toBe(false);
    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('loadTokens is an alias for hydrate (backward compat)', async () => {
    mockGetItem.mockResolvedValue(null);

    await useAuthStore.getState().loadTokens();

    const state = useAuthStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.isHydrated).toBe(true);
  });

  it('updateProfile merges partial user data', () => {
    useAuthStore.setState({
      user: { id: '1', email: 'manager@test.com', username: 'old', globalRole: 'manager' },
    });

    useAuthStore.getState().updateProfile({ username: 'new-username' });

    const state = useAuthStore.getState();
    expect(state.user?.username).toBe('new-username');
    expect(state.user?.email).toBe('manager@test.com');
  });

  it('loginWithOAuth stores tokens and user from OAuth mutation', async () => {
    mockMutate.mockResolvedValueOnce({
      data: {
        loginWithOAuth: {
          accessToken: 'oauth-access',
          refreshToken: 'oauth-refresh',
          user: { id: '2', email: 'oauth@test.com', username: 'oauth-user', globalRole: 'manager' },
        },
      },
    });

    await useAuthStore.getState().loginWithOAuth('google', 'google-id-token');

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('oauth-access');
    expect(state.user?.email).toBe('oauth@test.com');
    expect(state.isAuthenticated).toBe(true);
  });
});
