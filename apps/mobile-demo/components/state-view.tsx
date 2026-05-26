import { ActivityIndicator, StyleSheet } from 'react-native';
import { GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { A11yButton } from './a11y-button';

interface Props {
  title: string;
  description?: string;
  detail?: string;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateView({
  title,
  description,
  detail,
  loading = false,
  actionLabel,
  onAction,
}: Props) {
  const accessibilityLabel = [title, description, detail].filter(Boolean).join('. ');

  return (
    <GlassSurface style={styles.surface} accessible accessibilityLabel={accessibilityLabel}>
      {loading && <ActivityIndicator color={TOKENS.colors.cyan} />}
      <Text variant="lg" weight="bold" style={styles.title}>
        {title}
      </Text>
      {description ? (
        <Text variant="sm" color="textSecondary" style={styles.description}>
          {description}
        </Text>
      ) : null}
      {detail ? (
        <Text variant="xs" color="textSecondary" style={styles.detail} selectable>
          {detail}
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
  detail: {
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  action: {
    alignSelf: 'stretch',
    marginTop: TOKENS.spacing.sm,
  },
});
