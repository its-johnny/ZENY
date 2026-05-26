import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, type ViewStyle, type StyleProp } from 'react-native';

interface FadeInViewProps {
  children: ReactNode;
  /** 0-based index. Used to stagger the animation of sibling items. */
  index?: number;
  /** Pixel distance to translate from (Y axis). Default: 12. */
  offset?: number;
  /** Extra delay before applying the staggered offset. */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Animated wrapper that fades + slides a child into view on mount. Honours the
 * user's reduce-motion accessibility preference. Use the `index` prop to
 * stagger a list of siblings (e.g. when iterating over a FlatList renderItem).
 */
export function FadeInView({
  children,
  index = 0,
  offset = 12,
  delay = 0,
  style,
}: FadeInViewProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offset)).current;

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      const reduced = await AccessibilityInfo.isReduceMotionEnabled().catch(
        () => false,
      );
      if (cancelled) return;
      if (reduced) {
        opacity.setValue(1);
        translateY.setValue(0);
        return;
      }
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 420,
          delay: delay + Math.min(index, 8) * 55,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 480,
          delay: delay + Math.min(index, 8) * 55,
          useNativeDriver: true,
        }),
      ]).start();
    };

    void start();

    return () => {
      cancelled = true;
    };
  }, [opacity, translateY, delay, index]);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}
