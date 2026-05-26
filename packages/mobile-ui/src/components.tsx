import * as React from 'react';
import {
  View,
  Text as RNText,
  StyleSheet,
  TouchableOpacity,
  TextInput as RNTextInput,
  Image,
  Platform,
  ActivityIndicator,
  Animated,
  ViewProps,
  TextProps as RNTextProps,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { TOKENS } from './tokens';

const BlurViewComponent = BlurView as any;
type ViewStyleProp = React.ComponentProps<typeof View>['style'];
type TextStyleProp = RNTextProps['style'];
type TextInputStyleProp = React.ComponentProps<typeof RNTextInput>['style'];


// --- SCREEN ---
export interface ScreenProps extends Omit<ViewProps, 'style'> {
  children?: React.ReactNode;
  style?: ViewStyleProp;
}

export function Screen({ children, style, ...rest }: ScreenProps) {
  return <View style={[styles.screen, style]} {...rest}>{children}</View>;
}

// --- SURFACE ---
export interface SurfaceProps extends Omit<ViewProps, 'style'> {
  children?: React.ReactNode;
  style?: ViewStyleProp;
  opaque?: boolean;
}

export function Surface({ children, style, opaque = false, ...rest }: SurfaceProps) {
  return (
    <View style={[opaque ? styles.surfaceOpaque : styles.surface, style]} {...rest}>
      {children}
    </View>
  );
}

// --- GLASS SURFACE ---
export interface GlassSurfaceProps extends Omit<ViewProps, 'style'> {
  children?: React.ReactNode;
  style?: ViewStyleProp;
  intensity?: number;
}

export function GlassSurface({ children, style, intensity = 25, ...rest }: GlassSurfaceProps) {
  if (Platform.OS === 'ios') {
    return (
      <BlurViewComponent intensity={intensity} tint="dark" style={[styles.glass, style]} {...rest}>
        <View style={styles.glassHighlight} />
        {children}
      </BlurViewComponent>
    );
  }
  // Android & Web fallback: Semi-transparent solid background
  return (
    <View style={[styles.glassFallback, style]} {...rest}>
      <View style={styles.glassHighlight} />
      {children}
    </View>
  );
}

// --- TEXT ---
export interface TextProps extends Omit<RNTextProps, 'style'> {
  children?: React.ReactNode;
  style?: TextStyleProp;
  variant?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'title';
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  color?: keyof typeof TOKENS.colors;
  numberOfLines?: number;
  accessibilityRole?: any;
}

export function Text({
  children,
  style,
  variant = 'md',
  weight = 'regular',
  color = 'text',
  numberOfLines,
  accessibilityRole,
  ...rest
}: TextProps) {
  return (
    <RNText
      numberOfLines={numberOfLines}
      accessibilityRole={accessibilityRole}
      style={[
        {
          fontSize: TOKENS.typography.sizes[variant],
          fontWeight: TOKENS.typography.weights[weight],
          color: TOKENS.colors[color],
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}


// --- BUTTON ---
export interface ButtonProps {
  onPress?: () => void;
  children: React.ReactNode;
  variant?: 'neon' | 'glass' | 'outline' | 'danger';
  style?: ViewStyleProp;
  textStyle?: TextStyleProp;
  loading?: boolean;
}

export function Button({
  onPress,
  children,
  variant = 'neon',
  style,
  textStyle,
  loading = false,
}: ButtonProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'neon':
        return [styles.btnNeon, TOKENS.shadows.glow];
      case 'glass':
        return styles.btnGlass;
      case 'danger':
        return styles.btnDanger;
      case 'outline':
      default:
        return styles.btnOutline;
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      style={[styles.btnBase, ...[getVariantStyles()].flat(), style]}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={TOKENS.colors.white} size="small" />
      ) : (
        <Text
          weight="bold"
          style={[
            (variant === 'neon' ? { color: TOKENS.colors.white } : {}) as any,
            textStyle,
          ]}
        >
          {children}
        </Text>
      )}
    </TouchableOpacity>
  );
}

// --- INPUT ---
export interface InputProps {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  secureTextEntry?: boolean;
  style?: TextInputStyleProp;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
}

export function Input({
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  style,
  keyboardType = 'default',
}: InputProps) {
  const [isFocused, setIsFocused] = React.useState(false);

  return (
    <RNTextInput
      placeholder={placeholder}
      placeholderTextColor={TOKENS.colors.textMuted}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={[
        styles.input,
        isFocused && styles.inputFocused,
        style,
      ]}
    />
  );
}

// --- BADGE ---
export interface BadgeProps {
  label: string;
  type?: 'success' | 'error' | 'warning' | 'info' | 'neon';
  style?: ViewStyleProp;
}

export function Badge({ label, type = 'info', style }: BadgeProps) {
  const bgColors = {
    success: 'rgba(16, 185, 129, 0.15)',
    error: 'rgba(239, 68, 68, 0.15)',
    warning: 'rgba(245, 158, 11, 0.15)',
    info: 'rgba(59, 130, 246, 0.15)',
    neon: 'rgba(123, 47, 190, 0.15)',
  };

  const textColors: Record<string, keyof typeof TOKENS.colors> = {
    success: 'success',
    error: 'error',
    warning: 'warning',
    info: 'info',
    neon: 'magenta',
  };

  const borderColors = {
    success: 'rgba(16, 185, 129, 0.3)',
    error: 'rgba(239, 68, 68, 0.3)',
    warning: 'rgba(245, 158, 11, 0.3)',
    info: 'rgba(59, 130, 246, 0.3)',
    neon: 'rgba(123, 47, 190, 0.3)',
  };

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bgColors[type],
          borderColor: borderColors[type],
        },
        style,
      ]}
    >
      <Text variant="xs" weight="bold" color={textColors[type]}>
        {label}
      </Text>
    </View>
  );
}

// --- EMPTY STATE ---
export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  style?: ViewStyleProp;
}

export function EmptyState({ title, description, icon, action, style }: EmptyStateProps) {
  return (
    <View style={[styles.emptyState, style]}>
      {icon && <View style={styles.emptyStateIcon}>{icon}</View>}
      <Text variant="lg" weight="bold" style={{ marginBottom: TOKENS.spacing.sm }}>
        {title}
      </Text>
      <Text
        variant="sm"
        color="textSecondary"
        style={{ textAlign: 'center', marginBottom: TOKENS.spacing.lg }}
      >
        {description}
      </Text>
      {action}
    </View>
  );
}

// --- SKELETON ---
export interface SkeletonProps {
  style?: ViewStyleProp;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
}

export function Skeleton({ style, width, height, borderRadius = TOKENS.radii.md }: SkeletonProps) {
  const animatedValue = React.useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [animatedValue]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height: height as any,
          borderRadius,
          opacity: animatedValue,
        },
        style,
      ]}
    />
  );
}

// --- LIST ROW ---
export interface ListRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyleProp;
}

export function ListRow({ title, subtitle, value, icon, onPress, style }: ListRowProps) {
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      onPress={onPress}
      style={[styles.listRow, style]}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        {icon && <View style={styles.listRowIcon}>{icon}</View>}
        <View style={{ flex: 1 }}>
          <Text weight="semibold">{title}</Text>
          {subtitle && (
            <Text variant="xs" color="textSecondary" style={{ marginTop: 2 }}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {value && (
        <Text variant="sm" weight="bold" color="cyan">
          {value}
        </Text>
      )}
    </Container>
  );
}

// --- METRIC CARD ---
export interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  style?: ViewStyleProp;
}

export function MetricCard({ title, value, change, trend, style }: MetricCardProps) {
  return (
    <GlassSurface style={[styles.metricCard, style]}>
      <Text variant="xs" color="textSecondary" weight="medium" style={{ textTransform: 'uppercase' }}>
        {title}
      </Text>
      <Text variant="xxl" weight="bold" style={{ marginVertical: TOKENS.spacing.xs }}>
        {value}
      </Text>
      {change && (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text
            variant="xs"
            weight="bold"
            color={trend === 'up' ? 'success' : trend === 'down' ? 'error' : 'textSecondary'}
          >
            {change}
          </Text>
          <Text variant="xs" color="textMuted" style={{ marginLeft: 4 }}>
            vs last month
          </Text>
        </View>
      )}
    </GlassSurface>
  );
}

// --- EVENT CARD ---
export interface EventCardProps {
  title: string;
  date: string;
  venue: string;
  imageUrl?: string | null;
  onPress?: () => void;
  style?: ViewStyleProp;
}

export function EventCard({ title, date, venue, imageUrl, onPress, style }: EventCardProps) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={style}>
      <GlassSurface style={styles.eventCard}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.eventCardImage} />
        ) : (
          <View style={styles.eventCardPlaceholder}>
            <Text weight="bold" color="magenta" variant="lg">
              ZENY
            </Text>
          </View>
        )}
        <View style={styles.eventCardContent}>
          <Text variant="xs" color="cyan" weight="bold" style={{ textTransform: 'uppercase' }}>
            {date}
          </Text>
          <Text variant="lg" weight="bold" style={{ marginVertical: 4 }}>
            {title}
          </Text>
          <Text variant="sm" color="textSecondary">
            {venue}
          </Text>
        </View>
      </GlassSurface>
    </TouchableOpacity>
  );
}

// --- TICKET CARD ---
export interface TicketCardLabels {
  holderLabel: string;
  codeLabel: string;
  statusActive: string;
  statusUsed: string;
  statusCancelled: string;
}

const DEFAULT_TICKET_CARD_LABELS: TicketCardLabels = {
  holderLabel: 'TICKET HOLDER',
  codeLabel: 'CODE',
  statusActive: 'Active',
  statusUsed: 'Scanned',
  statusCancelled: 'Cancelled',
};

export interface TicketCardProps {
  title: string;
  date: string;
  holder: string;
  code: string;
  status: 'ACTIVE' | 'USED' | 'CANCELLED';
  labels?: TicketCardLabels;
  style?: ViewStyleProp;
}

export function TicketCard({ title, date, holder, code, status, labels, style }: TicketCardProps) {
  const l = labels ?? DEFAULT_TICKET_CARD_LABELS;

  const statusLabels = {
    ACTIVE: l.statusActive,
    USED: l.statusUsed,
    CANCELLED: l.statusCancelled,
  };

  const statusTypes: Record<string, 'success' | 'info' | 'error'> = {
    ACTIVE: 'success',
    USED: 'info',
    CANCELLED: 'error',
  };

  return (
    <GlassSurface style={[styles.ticketCard, style]}>
      {/* Physical ticket top refraction light */}
      <View style={styles.ticketTopBorder} />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, paddingRight: TOKENS.spacing.sm }}>
          <Text variant="lg" weight="bold">
            {title}
          </Text>
          <Text variant="xs" color="cyan" weight="medium" style={{ marginTop: 2 }}>
            {date}
          </Text>
        </View>
        <Badge label={statusLabels[status]} type={statusTypes[status]} />
      </View>

      {/* Dotted cutting separator line */}
      <View style={styles.ticketDottedLine} />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text variant="xs" color="textMuted">
            {l.holderLabel}
          </Text>
          <Text variant="sm" weight="semibold" style={{ marginTop: 2 }}>
            {holder}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text variant="xs" color="textMuted">
            {l.codeLabel}
          </Text>
          <Text variant="sm" weight="bold" color="magenta" style={{ marginTop: 2, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>
            {code}
          </Text>
        </View>
      </View>
    </GlassSurface>
  );
}

// --- SCANNER STATUS ---
export interface ScannerStatusProps {
  isOnline: boolean;
  pendingSyncCount: number;
  lastSyncTime?: string;
  style?: ViewStyleProp;
}

export function ScannerStatus({ isOnline, pendingSyncCount, lastSyncTime, style }: ScannerStatusProps) {
  return (
    <GlassSurface style={[styles.scannerStatus, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isOnline ? TOKENS.colors.success : TOKENS.colors.warning },
            ]}
          />
          <Text weight="bold" style={{ marginLeft: 8 }}>
            {isOnline ? 'Online Scanner Mode' : 'Offline Mode (Local Cache)'}
          </Text>
        </View>
        {pendingSyncCount > 0 && (
          <Badge label={`${pendingSyncCount} pending`} type="neon" />
        )}
      </View>
      {lastSyncTime && (
        <Text variant="xs" color="textSecondary" style={{ marginTop: 6 }}>
          Last sync: {lastSyncTime}
        </Text>
      )}
    </GlassSurface>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: TOKENS.colors.background,
    padding: TOKENS.spacing.md,
  },
  surface: {
    backgroundColor: TOKENS.colors.cardBackground,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
  },
  surfaceOpaque: {
    backgroundColor: TOKENS.colors.cardBackgroundOpaque,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
  },
  glass: {
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    padding: TOKENS.spacing.md,
    overflow: 'hidden',
  },
  glassFallback: {
    backgroundColor: 'rgba(20, 20, 30, 0.75)',
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: TOKENS.spacing.md,
  },
  glassHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  btnBase: {
    height: 48,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: TOKENS.spacing.lg,
  },
  btnNeon: {
    backgroundColor: TOKENS.colors.violet,
  },
  btnGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  btnDanger: {
    backgroundColor: TOKENS.colors.error,
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  input: {
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    borderRadius: TOKENS.radii.md,
    paddingHorizontal: TOKENS.spacing.md,
    color: TOKENS.colors.white,
    fontSize: TOKENS.typography.sizes.md,
    marginBottom: TOKENS.spacing.md,
  },
  inputFocused: {
    borderColor: TOKENS.colors.violet,
    shadowColor: TOKENS.colors.violet,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: TOKENS.radii.full,
    borderWidth: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: TOKENS.spacing.xl,
    borderRadius: TOKENS.radii.xl,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  emptyStateIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: TOKENS.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  skeleton: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: TOKENS.spacing.md,
    borderBottomWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  listRowIcon: {
    marginRight: TOKENS.spacing.md,
    width: 36,
    height: 36,
    borderRadius: TOKENS.radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  metricCard: {
    minHeight: 110,
    justifyContent: 'space-between',
  },
  eventCard: {
    padding: 0,
    borderRadius: TOKENS.radii.xl,
    overflow: 'hidden',
  },
  eventCardImage: {
    height: 150,
    width: '100%',
    objectFit: 'cover',
  },
  eventCardPlaceholder: {
    height: 150,
    width: '100%',
    backgroundColor: 'rgba(123, 47, 190, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCardContent: {
    padding: TOKENS.spacing.md,
  },
  ticketCard: {
    padding: TOKENS.spacing.lg,
    borderRadius: TOKENS.radii.xl,
    borderStyle: 'solid',
  },
  ticketTopBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: TOKENS.colors.violet,
  },
  ticketDottedLine: {
    height: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderStyle: 'dashed',
    marginVertical: TOKENS.spacing.lg,
  },
  scannerStatus: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
