/**
 * Unit tests for the manager token store.
 * Uses explicit @jest/globals imports — no implicit globals needed.
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../../lib/auth/token-store';

jest.mock('expo-secure-store');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any;

const mockSetItem = (jest.fn() as jest.MockedFunction<AnyFn>).mockResolvedValue(undefined);
const mockDeleteItem = (jest.fn() as jest.MockedFunction<AnyFn>).mockResolvedValue(undefined);
const mockGetItem = (jest.fn() as jest.MockedFunction<AnyFn>).mockResolvedValue(null);

(SecureStore as unknown as Record<string, unknown>).setItemAsync = mockSetItem;
(SecureStore as unknown as Record<string, unknown>).deleteItemAsync = mockDeleteItem;
(SecureStore as unknown as Record<string, unknown>).getItemAsync = mockGetItem;

describe('useAuthStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ accessToken: null, refreshToken: null, isLoading: true });
  });

  it('setTokens persists tokens to SecureStore and updates state', async () => {
    await useAuthStore.getState().setTokens('access-abc', 'refresh-xyz');

    expect(mockSetItem).toHaveBeenCalledWith('zeny_manager_access_token', 'access-abc');
    expect(mockSetItem).toHaveBeenCalledWith('zeny_manager_refresh_token', 'refresh-xyz');

    const { accessToken, refreshToken } = useAuthStore.getState();
    expect(accessToken).toBe('access-abc');
    expect(refreshToken).toBe('refresh-xyz');
  });

  it('clearTokens removes tokens from SecureStore and clears state', async () => {
    useAuthStore.setState({ accessToken: 'access-abc', refreshToken: 'refresh-xyz' });

    await useAuthStore.getState().clearTokens();

    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_manager_access_token');
    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_manager_refresh_token');

    const { accessToken, refreshToken } = useAuthStore.getState();
    expect(accessToken).toBeNull();
    expect(refreshToken).toBeNull();
  });

  it('loadTokens reads from SecureStore and sets isLoading to false', async () => {
    mockGetItem
      .mockResolvedValueOnce('stored-access')
      .mockResolvedValueOnce('stored-refresh');

    await useAuthStore.getState().loadTokens();

    const { accessToken, refreshToken, isLoading } = useAuthStore.getState();
    expect(accessToken).toBe('stored-access');
    expect(refreshToken).toBe('stored-refresh');
    expect(isLoading).toBe(false);
  });

  it('loadTokens sets null tokens when SecureStore is empty', async () => {
    mockGetItem.mockResolvedValue(null);

    await useAuthStore.getState().loadTokens();

    const { accessToken, refreshToken, isLoading } = useAuthStore.getState();
    expect(accessToken).toBeNull();
    expect(refreshToken).toBeNull();
    expect(isLoading).toBe(false);
  });
});
