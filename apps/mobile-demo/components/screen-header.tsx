import { type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { Text, TOKENS } from '@zeny/mobile-ui';
import { FadeInView } from '@/components/fade-in-view';

interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: ReactNode;
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Premium liquid-glass header for the top of each tab screen. Subtitle goes
 * below in soft tone and the optional `trailing` slot is right-aligned.
 */
export function ScreenHeader({
  eyebrow,
  title,
  description,
  badge,
  trailing,
  style,
}: ScreenHeaderProps) {
  return (
    <FadeInView index={0}>
      <View style={[styles.wrap, style]}>
        <View style={styles.left}>
          {eyebrow ? (
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text variant="xs" color="textSecondary" weight="bold" style={styles.eyebrow}>
                {eyebrow}
              </Text>
            </View>
          ) : null}
          <Text variant="xxl" weight="bold" accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {description ? (
            <Text variant="sm" color="textSecondary" style={styles.description}>
              {description}
            </Text>
          ) : null}
          {badge ? <View style={styles.badgeWrap}>{badge}</View> : null}
        </View>
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.sm,
  },
  left: {
    flex: 1,
    gap: 6,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: TOKENS.colors.cyan,
  },
  eyebrow: {
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    letterSpacing: -0.3,
  },
  description: {
    marginTop: 2,
  },
  badgeWrap: {
    flexDirection: 'row',
    marginTop: 4,
  },
  trailing: {
    paddingTop: 6,
  },
});
