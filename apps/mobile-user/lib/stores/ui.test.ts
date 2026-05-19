/**
 * Unit tests for the UI Store.
 * Validates: Requirements 12.2, 13.1
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Mock expo-secure-store
const mockStorage = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockStorage.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => {
    mockStorage.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string) => {
    mockStorage.delete(key);
    return Promise.resolve();
  }),
}));

// Mock i18n — must use factory that returns the mock inline
jest.mock('@/lib/i18n', () => ({
  __esModule: true,
  default: {
    language: 'es',
    changeLanguage: jest.fn(),
  },
}));

import i18n from '@/lib/i18n';
import { useUIStore } from './ui';

const mockChangeLanguage = i18n.changeLanguage as jest.Mock;

describe('useUIStore', () => {
  beforeEach(() => {
    // Reset store state between tests
    useUIStore.setState({
      theme: 'system',
      locale: 'es',
      hapticEnabled: true,
      soundEnabled: true,
    });
    mockChangeLanguage.mockClear();
    mockStorage.clear();
  });

  it('should have correct default values', () => {
    const state = useUIStore.getState();
    expect(state.theme).toBe('system');
    expect(state.locale).toBe('es');
    expect(state.hapticEnabled).toBe(true);
    expect(state.soundEnabled).toBe(true);
  });

  it('setTheme should update theme preference', () => {
    useUIStore.getState().setTheme('dark');
    expect(useUIStore.getState().theme).toBe('dark');

    useUIStore.getState().setTheme('light');
    expect(useUIStore.getState().theme).toBe('light');

    useUIStore.getState().setTheme('system');
    expect(useUIStore.getState().theme).toBe('system');
  });

  it('setLocale should update locale and call i18n.changeLanguage', () => {
    useUIStore.getState().setLocale('en');

    expect(useUIStore.getState().locale).toBe('en');
    expect(mockChangeLanguage).toHaveBeenCalledWith('en');
  });

  it('setLocale to es should call i18n.changeLanguage with es', () => {
    useUIStore.getState().setLocale('en');
    mockChangeLanguage.mockClear();

    useUIStore.getState().setLocale('es');

    expect(useUIStore.getState().locale).toBe('es');
    expect(mockChangeLanguage).toHaveBeenCalledWith('es');
  });

  it('toggleHaptic should flip hapticEnabled', () => {
    expect(useUIStore.getState().hapticEnabled).toBe(true);

    useUIStore.getState().toggleHaptic();
    expect(useUIStore.getState().hapticEnabled).toBe(false);

    useUIStore.getState().toggleHaptic();
    expect(useUIStore.getState().hapticEnabled).toBe(true);
  });

  it('toggleSound should flip soundEnabled', () => {
    expect(useUIStore.getState().soundEnabled).toBe(true);

    useUIStore.getState().toggleSound();
    expect(useUIStore.getState().soundEnabled).toBe(false);

    useUIStore.getState().toggleSound();
    expect(useUIStore.getState().soundEnabled).toBe(true);
  });
});
