import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { TOKENS } from '@zeny/mobile-ui';

interface AnimatedOrbsProps {
  variant?: 'shell' | 'feature';
}

/**
 * Decorative gradient orbs used as section backgrounds for the mobile
 * liquid-glass aesthetic. Honours reduce-motion via AccessibilityInfo.
 */
export function AnimatedOrbs({ variant = 'shell' }: AnimatedOrbsProps) {
  const orbA = useRef(new Animated.Value(0)).current;
  const orbB = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;

    const loop = (value: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );

    const start = async () => {
      try {
        const reduced = await AccessibilityInfo.isReduceMotionEnabled();
        if (cancelled || reduced) return;
        loop(orbA, 8000).start();
        loop(orbB, 11000).start();
      } catch {
        // ignore — leaves orbs static if accessibility API fails
      }
    };

    void start();

    return () => {
      cancelled = true;
      orbA.stopAnimation();
      orbB.stopAnimation();
    };
  }, [orbA, orbB]);

  const translateA = orbA.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 28],
  });
  const scaleA = orbA.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.08],
  });
  const translateB = orbB.interpolate({
    inputRange: [0, 1],
    outputRange: [24, -22],
  });
  const scaleB = orbB.interpolate({
    inputRange: [0, 1],
    outputRange: [1.05, 0.95],
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.orb,
          styles.orbViolet,
          variant === 'feature' ? styles.orbViolet_compact : styles.orbViolet_shell,
          {
            transform: [
              { translateX: translateA },
              { translateY: translateA },
              { scale: scaleA },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.orb,
          styles.orbMagenta,
          variant === 'feature' ? styles.orbMagenta_compact : styles.orbMagenta_shell,
          {
            transform: [
              { translateX: translateB },
              { translateY: translateB },
              { scale: scaleB },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.orb,
          styles.orbCyan,
          variant === 'feature' ? styles.orbCyan_compact : styles.orbCyan_shell,
          {
            transform: [
              { translateY: translateA },
              { scale: scaleB },
            ],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    borderRadius: 9999,
    opacity: 0.5,
  },
  orbViolet: {
    backgroundColor: TOKENS.colors.violet,
  },
  orbViolet_shell: {
    top: -120,
    left: -100,
    width: 320,
    height: 320,
    opacity: 0.22,
  },
  orbViolet_compact: {
    top: -60,
    left: -60,
    width: 200,
    height: 200,
    opacity: 0.18,
  },
  orbMagenta: {
    backgroundColor: TOKENS.colors.magenta,
  },
  orbMagenta_shell: {
    bottom: -100,
    right: -80,
    width: 280,
    height: 280,
    opacity: 0.2,
  },
  orbMagenta_compact: {
    bottom: -60,
    right: -50,
    width: 180,
    height: 180,
    opacity: 0.16,
  },
  orbCyan: {
    backgroundColor: TOKENS.colors.cyan,
  },
  orbCyan_shell: {
    top: '40%',
    left: '40%',
    width: 220,
    height: 220,
    opacity: 0.14,
  },
  orbCyan_compact: {
    top: '50%',
    left: '50%',
    width: 140,
    height: 140,
    opacity: 0.1,
  },
});
