/**
 * Manager group layout — stack navigator for advanced management screens.
 * These screens are accessible from the tabs but render without the tab bar.
 */
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

export default function ManagerLayout() {
  const { t } = useTranslation();

  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen
        name="settings/index"
        options={{ title: t('settings.title') }}
      />
      <Stack.Screen
        name="events/index"
        options={{ title: t('events.allEvents') }}
      />
    </Stack>
  );
}
