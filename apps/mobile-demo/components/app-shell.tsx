import { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen, TOKENS } from '@zeny/mobile-ui';
import { ApiStatusBanner } from '@/components/api-status-banner';
import { AnimatedOrbs } from '@/components/animated-orbs';

interface AppShellProps extends PropsWithChildren {
  /**
   * When `true` (default) shows the animated liquid-glass orbs as a backdrop.
   * Set to `false` on screens that need a calmer surface (e.g. scanner camera).
   */
  withOrbs?: boolean;
}

export function AppShell({ children, withOrbs = true }: AppShellProps) {
  const insets = useSafeAreaInsets();

  return (
    <Screen style={styles.screen}>
      {withOrbs && <AnimatedOrbs variant="shell" />}
      <View pointerEvents="none" style={styles.refractionBandTop} />
      <View pointerEvents="none" style={styles.refractionBandBottom} />
      <View style={[styles.content, { paddingTop: insets.top + TOKENS.spacing.sm }]}>
        <ApiStatusBanner />
        <View style={styles.body}>{children}</View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 0,
    backgroundColor: TOKENS.colors.background,
  },
  content: {
    flex: 1,
    gap: TOKENS.spacing.md,
    padding: TOKENS.spacing.md,
  },
  body: {
    flex: 1,
  },
  refractionBandTop: {
    position: 'absolute',
    top: 14,
    left: -64,
    right: -64,
    height: 120,
    backgroundColor: 'rgba(6, 182, 212, 0.07)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    transform: [{ rotate: '-7deg' }],
  },
  refractionBandBottom: {
    position: 'absolute',
    bottom: 76,
    left: -80,
    right: -80,
    height: 104,
    backgroundColor: 'rgba(192, 38, 211, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    transform: [{ rotate: '6deg' }],
  },
});
