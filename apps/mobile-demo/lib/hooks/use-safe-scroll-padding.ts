import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TOKENS } from '@zeny/mobile-ui';

/** Extra bottom padding for ScrollView content above system gestures or tab bars. */
export function useSafeScrollPadding(extraBottom = TOKENS.spacing.lg): { paddingBottom: number } {
  const insets = useSafeAreaInsets();
  return {
    paddingBottom: Math.max(insets.bottom, TOKENS.spacing.md) + extraBottom,
  };
}

/** Bottom padding for tab screens so lists clear the tab bar and Android gestures. */
export function useTabScrollPadding(extraBottom = TOKENS.spacing.md): { paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const tabBarClearance = 56 + Math.max(insets.bottom, 8);
  return {
    paddingBottom: tabBarClearance + extraBottom,
  };
}
