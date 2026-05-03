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

  it('setTokens stores tokens in SecureStore and updates state', async () => {
    await useAuthStore.getState().setTokens('access-123', 'refresh-456');

    expect(mockSetItem).toHaveBeenCalledWith('zeny_access_token', 'access-123');
    expect(mockSetItem).toHaveBeenCalledWith('zeny_refresh_token', 'refresh-456');

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('access-123');
    expect(state.refreshToken).toBe('refresh-456');
  });

  it('clearTokens removes tokens from SecureStore and clears state', async () => {
    useAuthStore.setState({ accessToken: 'access-123', refreshToken: 'refresh-456' });

    await useAuthStore.getState().clearTokens();

    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_access_token');
    expect(mockDeleteItem).toHaveBeenCalledWith('zeny_refresh_token');

    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
  });

  it('loadTokens reads from SecureStore and updates state', async () => {
    mockGetItem
      .mockResolvedValueOnce('stored-access')
      .mockResolvedValueOnce('stored-refresh');

    await useAuthStore.getState().loadTokens();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('stored-access');
    expect(state.refreshToken).toBe('stored-refresh');
    expect(state.isLoading).toBe(false);
  });

  it('loadTokens sets isLoading to false even when no tokens stored', async () => {
    mockGetItem.mockResolvedValue(null);

    await useAuthStore.getState().loadTokens();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.isLoading).toBe(false);
  });
});
