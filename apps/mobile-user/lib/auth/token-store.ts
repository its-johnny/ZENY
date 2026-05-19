/**
 * Full Auth Store for the consumer app (mobile-user).
 * Implements the AuthStore interface from the design spec.
 *
 * Responsibilities:
 * - Persist JWT tokens in SecureStore (Keychain iOS / EncryptedSharedPreferences Android)
 * - Hydrate auth state on app start by verifying tokens with the backend
 * - Provide login, register, OAuth, logout, and token refresh actions
 * - Maintain backward compatibility with existing screens (accessToken, setTokens, clearTokens, loadTokens)
 *
 * Security:
 * - Tokens are NEVER stored in AsyncStorage or logged
 * - SecureStore is the sole persistence layer for sensitive credentials
 */
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { gql } from '@apollo/client';
import { apolloClient } from '@/lib/apollo/client';

// ─── SecureStore Keys ─────────────────────────────────────────────────────────
const ACCESS_TOKEN_KEY = 'zeny_access_token';
const REFRESH_TOKEN_KEY = 'zeny_refresh_token';

// ─── GraphQL Operations (inline to avoid circular deps with Apollo client) ────
const CURRENT_USER_QUERY = gql`
  query CurrentUser {
    currentUser {
      id
      email
      username
      phone
      avatarUrl
      language
      globalRole
      verified
      createdAt
      updatedAt
    }
  }
`;

const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
      user {
        id
        email
        username
        globalRole
      }
    }
  }
`;

const LOGIN_WITH_OAUTH_MUTATION = gql`
  mutation LoginWithOAuth($input: OAuthLoginInput!) {
    loginWithOAuth(input: $input) {
      accessToken
      refreshToken
      user {
        id
        email
        username
        globalRole
      }
    }
  }
`;

const REGISTER_MUTATION = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      accessToken
      refreshToken
      user {
        id
        email
        username
        globalRole
      }
    }
  }
`;

const REFRESH_TOKEN_MUTATION = gql`
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      accessToken
      refreshToken
    }
  }
`;

// ─── Types ────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  username: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  language?: string | null;
  globalRole: string;
  verified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  username?: string;
  phone?: string;
  acceptTerms: boolean;
}

interface AuthState {
  // State
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;

  // Actions — full AuthStore interface
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithOAuth: (provider: 'google' | 'apple', idToken: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokens: () => Promise<boolean>;
  updateProfile: (input: Partial<User>) => void;

  // Backward-compatible actions (used by existing screens)
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  clearTokens: () => Promise<void>;
  loadTokens: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // ─── Initial State ────────────────────────────────────────────────────────
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
  isHydrated: false,

  // ─── hydrate() ────────────────────────────────────────────────────────────
  // Reads tokens from SecureStore, verifies with currentUser query.
  // If token is valid → sets user + isAuthenticated.
  // If token is expired → attempts refresh.
  // If refresh fails → clears everything.
  hydrate: async () => {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
        SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
      ]);

      if (!accessToken) {
        set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false, isLoading: false, isHydrated: true });
        return;
      }

      set({ accessToken, refreshToken });

      // Verify token with backend
      try {
        const { data } = await apolloClient.query<{ currentUser: User | null }>({
          query: CURRENT_USER_QUERY,
          fetchPolicy: 'network-only',
        });

        if (data?.currentUser) {
          set({
            user: data.currentUser,
            isAuthenticated: true,
            isLoading: false,
            isHydrated: true,
          });
        } else {
          // No user returned — token invalid
          await get().clearTokens();
          set({ isLoading: false, isHydrated: true });
        }
      } catch {
        // Query failed (possibly expired token) — try refresh
        if (refreshToken) {
          const success = await get().refreshTokens();
          if (success) {
            // Retry currentUser after refresh
            try {
              const { data } = await apolloClient.query<{ currentUser: User | null }>({
                query: CURRENT_USER_QUERY,
                fetchPolicy: 'network-only',
              });
              if (data?.currentUser) {
                set({ user: data.currentUser, isAuthenticated: true, isLoading: false, isHydrated: true });
                return;
              }
            } catch {
              // Still failing after refresh — clear
            }
          }
        }
        await get().clearTokens();
        set({ isLoading: false, isHydrated: true });
      }
    } catch {
      // SecureStore read failure — start fresh
      set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false, isLoading: false, isHydrated: true });
    }
  },

  // ─── login() ──────────────────────────────────────────────────────────────
  login: async (email: string, password: string) => {
    const { data } = await apolloClient.mutate<{ login: { accessToken: string; refreshToken: string; user: User } }>({
      mutation: LOGIN_MUTATION,
      variables: { input: { email, password } },
    });

    const { accessToken, refreshToken, user } = data!.login;
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
    set({ accessToken, refreshToken, user, isAuthenticated: true });
  },

  // ─── loginWithOAuth() ─────────────────────────────────────────────────────
  loginWithOAuth: async (provider: 'google' | 'apple', idToken: string) => {
    const { data } = await apolloClient.mutate<{ loginWithOAuth: { accessToken: string; refreshToken: string; user: User } }>({
      mutation: LOGIN_WITH_OAUTH_MUTATION,
      variables: { input: { provider, idToken } },
    });

    const { accessToken, refreshToken, user } = data!.loginWithOAuth;
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
    set({ accessToken, refreshToken, user, isAuthenticated: true });
  },

  // ─── register() ───────────────────────────────────────────────────────────
  register: async (input: RegisterInput) => {
    const { data } = await apolloClient.mutate<{ register: { accessToken: string; refreshToken: string; user: User } }>({
      mutation: REGISTER_MUTATION,
      variables: { input },
    });

    const { accessToken, refreshToken, user } = data!.register;
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
    set({ accessToken, refreshToken, user, isAuthenticated: true });
  },

  // ─── logout() ─────────────────────────────────────────────────────────────
  logout: async () => {
    // Clear SecureStore
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);

    // Reset Apollo cache to remove any cached user data
    await apolloClient.resetStore().catch(() => {
      // resetStore can throw if there are active queries — safe to ignore
    });

    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  },

  // ─── refreshTokens() ─────────────────────────────────────────────────────
  refreshTokens: async () => {
    try {
      const currentRefreshToken = get().refreshToken ?? await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
      if (!currentRefreshToken) return false;

      const { data } = await apolloClient.mutate<{ refreshToken: { accessToken: string; refreshToken: string } }>({
        mutation: REFRESH_TOKEN_MUTATION,
        variables: { refreshToken: currentRefreshToken },
      });

      const { accessToken, refreshToken } = data!.refreshToken;
      await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
      set({ accessToken, refreshToken });
      return true;
    } catch {
      // Refresh failed — clear tokens
      await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
      return false;
    }
  },

  // ─── updateProfile() ──────────────────────────────────────────────────────
  updateProfile: (input: Partial<User>) => {
    const currentUser = get().user;
    if (currentUser) {
      set({ user: { ...currentUser, ...input } });
    }
  },

  // ─── Backward-compatible actions ──────────────────────────────────────────
  // These are kept for existing screens that directly call setTokens/clearTokens.
  setTokens: async (accessToken: string, refreshToken: string) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
    set({ accessToken, refreshToken, isAuthenticated: true });
  },

  clearTokens: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
  },

  // loadTokens is an alias for hydrate (backward compat with root layout)
  loadTokens: async () => {
    await get().hydrate();
  },
}));
