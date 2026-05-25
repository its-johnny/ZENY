import { create } from 'zustand';
import { CURRENT_USER_QUERY, LOGIN_MUTATION, REGISTER_MUTATION } from '@zeny/api-client';
import { apolloClient, clearTokens, hydrateAccessToken, persistTokens } from '@/lib/apollo/client';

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
    } catch {
      await clearTokens();
      set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    const { data } = await apolloClient.mutate<{
      login: { accessToken: string; refreshToken: string; user: DemoUser };
    }>({
      mutation: LOGIN_MUTATION,
      variables: { input: { email, password } },
    });
    if (!data?.login) throw new Error('Login failed');
    await persistTokens(data.login.accessToken, data.login.refreshToken);
    set({ user: data.login.user, isAuthenticated: true, isHydrated: true, isLoading: false });
  },

  register: async (input: RegisterInput) => {
    const { data } = await apolloClient.mutate<{
      register: { accessToken: string; refreshToken: string; user: DemoUser };
    }>({
      mutation: REGISTER_MUTATION,
      variables: { input },
    });
    if (!data?.register) throw new Error('Register failed');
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
