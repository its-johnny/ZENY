import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

export default function ScannerLayout() {
  const { t } = useTranslation();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="activate" options={{ title: t('scanner.activate') }} />
      <Stack.Screen name="scan" options={{ title: t('scanner.scan') }} />
    </Stack>
  );
}
