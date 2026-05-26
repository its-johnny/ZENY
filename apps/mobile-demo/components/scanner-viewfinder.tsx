import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Text, TOKENS } from '@zeny/mobile-ui';

const VIEWFINDER_SIZE = 248;
const LINE_TRAVEL = VIEWFINDER_SIZE - 8;

interface ScannerViewfinderProps {
  scanning?: boolean;
  hint?: string;
  children: ReactNode;
}

function Corner({ style }: { style: object }) {
  return <View style={[styles.corner, style]} />;
}

export function ScannerViewfinder({ scanning = false, hint, children }: ScannerViewfinderProps) {
  const lineProgress = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    lineProgress.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [lineProgress]);

  useEffect(() => {
    pulse.value = scanning
      ? withRepeat(
          withSequence(
            withTiming(1.04, { duration: 450 }),
            withTiming(1, { duration: 450 }),
          ),
          -1,
          false,
        )
      : withTiming(1, { duration: 200 });
  }, [pulse, scanning]);

  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lineProgress.value * LINE_TRAVEL }],
    opacity: 0.55 + lineProgress.value * 0.45,
  }));

  const frameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={styles.root}>
      <View style={styles.cameraLayer}>{children}</View>

      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.dimTop} />
        <View style={styles.middleRow}>
          <View style={styles.dimSide} />
          <Animated.View style={[styles.viewfinder, frameStyle]}>
            <Corner style={styles.cornerTL} />
            <Corner style={styles.cornerTR} />
            <Corner style={styles.cornerBL} />
            <Corner style={styles.cornerBR} />
            <Animated.View style={[styles.scanLine, lineStyle]}>
              <View style={styles.scanLineGlow} />
            </Animated.View>
          </Animated.View>
          <View style={styles.dimSide} />
        </View>
        <View style={styles.dimBottom}>
          {hint ? (
            <Text variant="xs" color="textSecondary" style={styles.hint}>
              {hint}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const cornerBase = {
  position: 'absolute' as const,
  width: 28,
  height: 28,
  borderColor: TOKENS.colors.cyan,
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  cameraLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  dimTop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  middleRow: {
    flexDirection: 'row',
    height: VIEWFINDER_SIZE,
  },
  dimSide: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  dimBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    paddingTop: TOKENS.spacing.sm,
    paddingHorizontal: TOKENS.spacing.md,
  },
  viewfinder: {
    width: VIEWFINDER_SIZE,
    height: VIEWFINDER_SIZE,
    position: 'relative',
  },
  corner: cornerBase,
  cornerTL: {
    ...cornerBase,
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTR: {
    ...cornerBase,
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBL: {
    ...cornerBase,
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBR: {
    ...cornerBase,
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  scanLine: {
    position: 'absolute',
    left: 4,
    right: 4,
    top: 4,
    height: 2,
  },
  scanLineGlow: {
    height: 2,
    backgroundColor: TOKENS.colors.cyan,
    shadowColor: TOKENS.colors.cyan,
    shadowOpacity: 0.95,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  hint: {
    textAlign: 'center',
  },
});
