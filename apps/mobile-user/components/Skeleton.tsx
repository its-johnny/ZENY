import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: object;
}

export function Skeleton({ width = '100%', height = 16, borderRadius = 8, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width: width as number, height, borderRadius, opacity },
        style,
      ]}
    />
  );
}

export function EventCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width="100%" height={140} borderRadius={0} />
      <View style={styles.cardBody}>
        <Skeleton width="80%" height={18} />
        <Skeleton width="60%" height={14} style={{ marginTop: 8 }} />
        <Skeleton width="40%" height={14} style={{ marginTop: 4 }} />
      </View>
    </View>
  );
}

export function EventCardHorizontalSkeleton() {
  return (
    <View style={styles.horizontalCard}>
      <Skeleton width={160} height={100} borderRadius={12} />
      <Skeleton width={160} height={14} style={{ marginTop: 8 }} />
      <Skeleton width={100} height={12} style={{ marginTop: 4 }} />
    </View>
  );
}

export function ProfileSkeleton() {
  return (
    <View style={styles.profileContainer}>
      <Skeleton width={80} height={80} borderRadius={40} />
      <Skeleton width="60%" height={20} style={{ marginTop: 16 }} />
      <Skeleton width="80%" height={14} style={{ marginTop: 8 }} />
      <Skeleton width="100%" height={14} style={{ marginTop: 24 }} />
      <Skeleton width="100%" height={14} style={{ marginTop: 8 }} />
      <Skeleton width="70%" height={14} style={{ marginTop: 8 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#e5e7eb',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardBody: {
    padding: 16,
  },
  horizontalCard: {
    width: 160,
    marginRight: 12,
  },
  profileContainer: {
    padding: 24,
    alignItems: 'center',
  },
});
