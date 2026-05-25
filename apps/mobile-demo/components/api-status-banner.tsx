import { Ionicons } from '@expo/vector-icons';
import { GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { StyleSheet, View } from 'react-native';
import { A11yButton } from '@/components/a11y-button';
import { useApiHealth } from '@/lib/hooks/use-api-health';
import { runtimeConfig } from '@/lib/config/runtime';

export function ApiStatusBanner() {
  const apiHealth = useApiHealth();

  if (apiHealth.status !== 'offline') {
    return null;
  }

  const reason = apiHealth.statusCode
    ? `Estado ${apiHealth.statusCode}`
    : apiHealth.reason ?? 'Sin respuesta';

  return (
    <GlassSurface
      style={styles.banner}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={`API desconectada. ${reason}. Revisa que el backend este encendido en ${runtimeConfig.apiBaseUrl}`}
    >
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <Ionicons name="cloud-offline-outline" size={18} color={TOKENS.colors.warning} />
          <Text variant="sm" weight="bold">Backend apagado</Text>
        </View>
        <Text variant="xs" color="textSecondary">
          Arranca la API en {runtimeConfig.apiBaseUrl}. La demo no podra cargar eventos, login ni tickets hasta que responda.
        </Text>
        <Text variant="xs" color="warning">{reason}</Text>
      </View>
      <A11yButton label="Reintentar conexion con la API" onPress={() => void apiHealth.refresh()} variant="glass" style={styles.retry}>
        Reintentar
      </A11yButton>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderColor: 'rgba(251, 191, 36, 0.38)',
    borderWidth: 1,
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.sm,
  },
  copy: {
    gap: TOKENS.spacing.xs,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: TOKENS.spacing.xs,
  },
  retry: {
    alignSelf: 'flex-start',
    minWidth: 132,
  },
});
