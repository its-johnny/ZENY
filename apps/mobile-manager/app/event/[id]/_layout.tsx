/**
 * Layout for event/[id] sub-routes.
 * Provides a Stack navigator for event detail, stats, and scanner tokens.
 */
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

export default function EventDetailLayout() {
  const { t } = useTranslation();

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: t('events.details') }} />
      <Stack.Screen name="stats" options={{ title: t('stats.title') }} />
      <Stack.Screen
        name="scanner-tokens"
        options={{ title: t('scannerTokens.title') }}
      />
    </Stack>
  );
}
