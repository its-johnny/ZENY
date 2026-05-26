import { create } from 'zustand';
import { Role } from '@zeny/types';
import { markSessionAuthenticated, resetSessionBootstrapState } from './session-bootstrap';

interface AuthState {
  accessToken: string | null;
  user: { id: string; email: string; username: string; globalRole: string; role: Role } | null;
  /** False until the initial silent refresh attempt finishes (or is skipped). */
  authReady: boolean;
  setAuth: (token: string, user: AuthState['user']) => void;
  clearAuth: () => void;
  setAuthReady: (ready: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  authReady: false,
  setAuth: (accessToken, user) => {
    markSessionAuthenticated();
    set({ accessToken, user, authReady: true });
  },
  clearAuth: () => {
    resetSessionBootstrapState();
    set({ accessToken: null, user: null, authReady: true });
  },
  setAuthReady: (authReady) => set({ authReady }),
}));
