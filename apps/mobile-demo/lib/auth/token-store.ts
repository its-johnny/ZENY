import { create } from 'zustand';
import { CURRENT_USER_QUERY, LOGIN_MUTATION, REGISTER_MUTATION } from '@zeny/api-client';
import { apolloClient, clearTokens, hydrateAccessToken, persistTokens } from '@/lib/apollo/client';
import { formatAuthError } from '@/lib/auth/errors';

/**
 * Returns true only for genuine authentication failures (the access token AND
 * its silent refresh were rejected). Network/server errors must NOT be treated
 * as auth failures, otherwise a momentary connectivity blip would log the user
 * out and wipe their stored session.
 */
function isAuthError(error: unknown): boolean {
  const err = error as {
    graphQLErrors?: Array<{ extensions?: { code?: string }; message?: string }>;
    networkError?: { statusCode?: number };
  };

  const hasAuthGraphQLError = err?.graphQLErrors?.some((gqlError) => {
    const code = gqlError?.extensions?.code?.toUpperCase();
    const message = gqlError?.message?.toLowerCase();
    return code === 'UNAUTHENTICATED' || message === 'unauthenticated' || message === 'unauthorized';
  });

  if (hasAuthGraphQLError) return true;

  const status = err?.networkError?.statusCode;
  return status === 401 || status === 403;
}

export interface CompanyRole {
  role: string;
  company?: { id: string; name: string; logoUrl?: string | null } | null;
}

export interface DemoUser {
  id: string;
  email: string;
  username?: string | null;
  globalRole?: string | null;
  companyRoles: CompanyRole[];
}

export interface RegisterInput {
  email: string;
  username: string;
  password: string;
}

interface AuthState {
  user: DemoUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: DemoUser | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: true,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const accessToken = await hydrateAccessToken();
      if (!accessToken) {
        set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false });
        return;
      }

      const { data } = await apolloClient.query<{ currentUser: DemoUser | null }>({
        query: CURRENT_USER_QUERY,
        fetchPolicy: 'network-only',
      });
      const currentUser = data?.currentUser ?? null;
      set({
        user: currentUser,
        isAuthenticated: Boolean(currentUser),
        isHydrated: true,
        isLoading: false,
      });
    } catch (error) {
      // Only drop the stored session on real auth failures. On network/server
      // errors we keep the tokens so a later retry (when connectivity returns)
      // can re-hydrate without forcing a fresh login.
      if (isAuthError(error)) {
        await clearTokens();
      }
      set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    let data: { login: { accessToken: string; refreshToken: string; user: DemoUser } } | null | undefined;
    try {
      const result = await apolloClient.mutate<{
        login: { accessToken: string; refreshToken: string; user: DemoUser };
      }>({
        mutation: LOGIN_MUTATION,
        variables: { input: { email, password } },
      });
      data = result.data;
    } catch (error) {
      throw new Error(formatAuthError(error), { cause: error });
    }
    if (!data?.login) throw new Error('Credenciales invalidas o API sin respuesta');
    await persistTokens(data.login.accessToken, data.login.refreshToken);
    set({ user: data.login.user, isAuthenticated: true, isHydrated: true, isLoading: false });
  },

  register: async (input: RegisterInput) => {
    let data: { register: { accessToken: string; refreshToken: string; user: DemoUser } } | null | undefined;
    try {
      const result = await apolloClient.mutate<{
        register: { accessToken: string; refreshToken: string; user: DemoUser };
      }>({
        mutation: REGISTER_MUTATION,
        variables: { input },
      });
      data = result.data;
    } catch (error) {
      throw new Error(formatAuthError(error), { cause: error });
    }
    if (!data?.register) throw new Error('No se pudo completar el registro');
    await persistTokens(data.register.accessToken, data.register.refreshToken);
    set({ user: data.register.user, isAuthenticated: true, isHydrated: true, isLoading: false });
  },

  logout: async () => {
    await clearTokens();
    await apolloClient.clearStore().catch(() => undefined);
    set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false });
  },

  setUser: (user: DemoUser | null) => {
    set({ user, isAuthenticated: Boolean(user) });
  },
}));
