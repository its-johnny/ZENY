import { ActivityIndicator, StyleSheet } from 'react-native';
import { GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { A11yButton } from './a11y-button';

interface Props {
  title: string;
  description?: string;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateView({ title, description, loading = false, actionLabel, onAction }: Props) {
  return (
    <GlassSurface style={styles.surface} accessible accessibilityLabel={description ? `${title}. ${description}` : title}>
      {loading && <ActivityIndicator color={TOKENS.colors.cyan} />}
      <Text variant="lg" weight="bold" style={styles.title}>
        {title}
      </Text>
      {description ? (
        <Text variant="sm" color="textSecondary" style={styles.description}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <A11yButton label={actionLabel} onPress={onAction} variant="glass" style={styles.action}>
          {actionLabel}
        </A11yButton>
      ) : null}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  surface: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.sm,
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    marginTop: TOKENS.spacing.sm,
  },
});
