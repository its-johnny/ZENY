import { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { Text, TOKENS } from '@zeny/mobile-ui';

interface Props extends PropsWithChildren {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'glass' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
}

export function A11yButton({ label, onPress, children, variant = 'primary', disabled = false, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text variant="sm" weight="bold" color="white" style={styles.text}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.sm,
    borderWidth: 1,
  },
  primary: {
    backgroundColor: TOKENS.colors.violet,
    borderColor: TOKENS.colors.borderActive,
  },
  glass: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderColor: TOKENS.colors.border,
  },
  danger: {
    backgroundColor: 'rgba(239,68,68,0.22)',
    borderColor: 'rgba(239,68,68,0.45)',
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  text: {
    textAlign: 'center',
  },
});
