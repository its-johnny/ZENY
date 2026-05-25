import { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen, TOKENS } from '@zeny/mobile-ui';
import { ApiStatusBanner } from '@/components/api-status-banner';

export function AppShell({ children }: PropsWithChildren) {
  return (
    <Screen style={styles.screen}>
      <View style={styles.refractionBandTop} />
      <View style={styles.refractionBandBottom} />
      <View style={styles.content}>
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
    backgroundColor: 'rgba(6, 182, 212, 0.09)',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    transform: [{ rotate: '-7deg' }],
  },
  refractionBandBottom: {
    position: 'absolute',
    bottom: 76,
    left: -80,
    right: -80,
    height: 104,
    backgroundColor: 'rgba(192, 38, 211, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    transform: [{ rotate: '6deg' }],
  },
});
