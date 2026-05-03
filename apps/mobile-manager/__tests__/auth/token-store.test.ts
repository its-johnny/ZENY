/**
 * Unit tests for the manager token store.
 * Verifies SecureStore integration and Zustand state transitions.
 */
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '@/lib/auth/token-store';

jest.mock('expo-secure-store');

const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

describe('useAuthStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset store state between tests
    useAuthStore.setState({ accessToken: null, refreshToken: null, isLoading: true });
  });

  it('setTokens persists tokens to SecureStore and updates state', async () => {
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    await useAuthStore.getState().setTokens('access-abc', 'refresh-xyz');

    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      'zeny_manager_access_token',
      'access-abc',
    );
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      'zeny_manager_refresh_token',
      'refresh-xyz',
    );

    const { accessToken, refreshToken } = useAuthStore.getState();
    expect(accessToken).toBe('access-abc');
    expect(refreshToken).toBe('refresh-xyz');
  });

  it('clearTokens removes tokens from SecureStore and clears state', async () => {
    mockSecureStore.deleteItemAsync.mockResolvedValue(undefined);
    useAuthStore.setState({ accessToken: 'access-abc', refreshToken: 'refresh-xyz' });

    await useAuthStore.getState().clearTokens();

    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith('zeny_manager_access_token');
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith('zeny_manager_refresh_token');

    const { accessToken, refreshToken } = useAuthStore.getState();
    expect(accessToken).toBeNull();
    expect(refreshToken).toBeNull();
  });

  it('loadTokens reads from SecureStore and sets isLoading to false', async () => {
    mockSecureStore.getItemAsync
      .mockResolvedValueOnce('stored-access')
      .mockResolvedValueOnce('stored-refresh');

    await useAuthStore.getState().loadTokens();

    const { accessToken, refreshToken, isLoading } = useAuthStore.getState();
    expect(accessToken).toBe('stored-access');
    expect(refreshToken).toBe('stored-refresh');
    expect(isLoading).toBe(false);
  });

  it('loadTokens sets null tokens when SecureStore is empty', async () => {
    mockSecureStore.getItemAsync.mockResolvedValue(null);

    await useAuthStore.getState().loadTokens();

    const { accessToken, refreshToken, isLoading } = useAuthStore.getState();
    expect(accessToken).toBeNull();
    expect(refreshToken).toBeNull();
    expect(isLoading).toBe(false);
  });
});
