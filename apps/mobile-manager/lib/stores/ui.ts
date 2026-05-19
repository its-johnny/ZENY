/**
 * UI Store — User preferences for theme, locale, haptic, and sound.
 * Persisted in SecureStore via zustand persist middleware.
 *
 * Validates: Requirements 12.2, 13.1
 *
 * - setLocale() calls i18n.changeLanguage() for immediate UI update without restart
 * - setTheme() persists preference (actual theme application handled by UI layer)
 * - hapticEnabled/soundEnabled default to true
 * - locale defaults to the device locale detected by i18n (or 'es' fallback)
 */
import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import i18n from '@/lib/i18n';

// ─── Custom Storage Adapter (SecureStore) ─────────────────────────────────────
const secureStoreAdapter: StateStorage = {
  getItem: async (key: string): Promise<string | null> => {
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    await SecureStore.deleteItemAsync(key);
  },
};

// ─── Types ────────────────────────────────────────────────────────────────────
export interface UIStore {
  theme: 'light' | 'dark' | 'system';
  locale: 'es' | 'en';
  hapticEnabled: boolean;
  soundEnabled: boolean;

  setTheme: (theme: UIStore['theme']) => void;
  setLocale: (locale: UIStore['locale']) => void;
  toggleHaptic: () => void;
  toggleSound: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────
export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      theme: 'system',
      locale: (i18n.language as UIStore['locale']) || 'es',
      hapticEnabled: true,
      soundEnabled: true,

      setTheme: (theme) => set({ theme }),

      setLocale: (locale) => {
        i18n.changeLanguage(locale);
        set({ locale });
      },

      toggleHaptic: () => set((state) => ({ hapticEnabled: !state.hapticEnabled })),

      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
    }),
    {
      name: 'zeny-ui-preferences',
      storage: createJSONStorage(() => secureStoreAdapter),
      partialize: (state) => ({
        theme: state.theme,
        locale: state.locale,
        hapticEnabled: state.hapticEnabled,
        soundEnabled: state.soundEnabled,
      }),
      onRehydrateStorage: () => (state) => {
        // After rehydration, sync i18n language with persisted locale
        if (state?.locale) {
          i18n.changeLanguage(state.locale);
        }
      },
    },
  ),
);
