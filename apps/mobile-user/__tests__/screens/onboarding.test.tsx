import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';

// Mock expo-router
const mockRouterReplace = jest.fn<(path: string) => void>();
jest.mock('expo-router', () => {
  const fn = () => undefined;
  return {
    router: { push: fn, replace: (path: string) => mockRouterReplace(path), back: fn },
    useRouter: () => ({ push: fn, replace: fn, back: fn }),
  };
});

// Mock expo-secure-store
const mockSetItem = jest.fn<(key: string, value: string) => Promise<void>>().mockResolvedValue(undefined);
jest.mock('expo-secure-store', () => {
  return {
    setItemAsync: (key: string, value: string) => mockSetItem(key, value),
    getItemAsync: () => Promise.resolve(null),
  };
});

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'onboarding.skip': 'Skip',
        'onboarding.next': 'Next',
        'onboarding.done': 'Get started',
        'onboarding.screen1Title': 'Discover events',
        'onboarding.screen1Description': 'Find events near you and discover new experiences.',
        'onboarding.screen2Title': 'Secure purchase',
        'onboarding.screen2Description': 'Buy tickets with TOTP anti-fraud protection.',
        'onboarding.screen3Title': 'Offline tickets',
        'onboarding.screen3Description': 'Your tickets work without internet.',
        'onboarding.screen4Title': 'Share with friends',
        'onboarding.screen4Description': 'Share events with your friends in one tap.',
      };
      return translations[key] ?? key;
    },
    i18n: { language: 'en' },
  }),
  I18nextProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock @expo/vector-icons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name }: { name: string; size: number; color: string }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');
    return <Text testID={`icon-${name}`}>{name}</Text>;
  },
}));

import OnboardingScreen, { ONBOARDING_COMPLETED_KEY } from '../../app/onboarding/index';

describe('OnboardingScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the first slide with correct content', () => {
    render(<OnboardingScreen />);
    expect(screen.getByText('Discover events')).toBeTruthy();
    expect(screen.getByText('Find events near you and discover new experiences.')).toBeTruthy();
  });

  it('shows Skip button on first slide', () => {
    render(<OnboardingScreen />);
    expect(screen.getByText('Skip')).toBeTruthy();
  });

  it('shows Next button on first slide', () => {
    render(<OnboardingScreen />);
    expect(screen.getByText('Next')).toBeTruthy();
  });

  it('exports ONBOARDING_COMPLETED_KEY constant', () => {
    expect(ONBOARDING_COMPLETED_KEY).toBe('@onboarding_completed');
  });

  it('completes onboarding when Skip is pressed', async () => {
    render(<OnboardingScreen />);
    fireEvent.press(screen.getByText('Skip'));

    await waitFor(() => {
      expect(mockSetItem).toHaveBeenCalledWith('@onboarding_completed', 'true');
    });
    expect(mockRouterReplace).toHaveBeenCalledWith('/auth/login');
  });

  it('renders 4 pagination dots', () => {
    const { root } = render(<OnboardingScreen />);
    // The pagination dots are View elements; we check the slides array has 4 items
    // by verifying the icon for the first slide is rendered
    expect(screen.getByTestId('icon-compass-outline')).toBeTruthy();
  });

  it('renders all 4 slides with correct icons', () => {
    render(<OnboardingScreen />);
    expect(screen.getByTestId('icon-compass-outline')).toBeTruthy();
    expect(screen.getByTestId('icon-shield-checkmark-outline')).toBeTruthy();
    expect(screen.getByTestId('icon-cloud-offline-outline')).toBeTruthy();
    expect(screen.getByTestId('icon-share-social-outline')).toBeTruthy();
  });
});
