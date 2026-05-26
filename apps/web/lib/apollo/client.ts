import { createZenyApolloClient, setAuthToken } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { fetchRefresh } from '@/lib/auth/refresh-lock';
import {
  hasWebRefreshCookie,
  waitForSessionBootstrap,
} from '@/lib/auth/session-bootstrap';

const graphqlUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/graphql';

export const webApolloClient = createZenyApolloClient({
  graphqlUrl,
  getAccessToken: () => useAuthStore.getState().accessToken,
  waitForAuthBootstrap: waitForSessionBootstrap,
  hasWebRefreshCookie,
  setAccessToken: (token) => {
    setAuthToken(token);
  },
  refreshAccessToken: async () => {
    const data = await fetchRefresh();
    // Synchronize both accessToken and user in the store (role is already mapped in /api/auth/refresh)
    useAuthStore.getState().setAuth(data.accessToken, data.user);
    setAuthToken(data.accessToken);
    return data.accessToken;
  },
  onUnauthorized: () => {
    useAuthStore.getState().clearAuth();
    setAuthToken(null);
  },
});

export function setWebAccessToken(token: string | null): void {
  // Sync the local variable representation in the shared client
  setAuthToken(token);
}
