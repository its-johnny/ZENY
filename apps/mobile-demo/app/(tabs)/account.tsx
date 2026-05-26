import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Badge, GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { ScreenHeader } from '@/components/screen-header';
import { FadeInView } from '@/components/fade-in-view';
import { A11yButton } from '@/components/a11y-button';
import { runtimeConfig } from '@/lib/config/runtime';
import { useDemoCheckoutCapability } from '@/lib/hooks/use-api-health';
import { canUseManagerMode } from '@/lib/auth/roles';
import { useAuthStore } from '@/lib/auth/token-store';
import { useTabScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

export default function AccountScreen() {
  const tabScrollPadding = useTabScrollPadding();
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const { demoCheckout } = useDemoCheckoutCapability();
  const isManager = canUseManagerMode(user);

  const onLogout = async () => {
    await logout();
    router.replace('/auth/login');
  };

  const initials = (user?.username || user?.email || '?')
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  return (
    <AppShell>
      <ScrollView contentContainerStyle={[styles.content, tabScrollPadding]}>
        <ScreenHeader
          eyebrow={t('account.eyebrow')}
          title={t('account.title')}
          description={t('account.description')}
        />

        <FadeInView index={1}>
          <GlassSurface style={styles.card}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text variant="lg" weight="bold" color="white">
                  {initials}
                </Text>
              </View>
              <View style={styles.profileText}>
                <Text variant="lg" weight="bold">
                  {user?.username || user?.email}
                </Text>
                <Text variant="sm" color="textSecondary" selectable>
                  {user?.email}
                </Text>
              </View>
            </View>
            <Badge
              label={isManager ? t('account.managerMode') : t('account.consumerMode')}
              type={isManager ? 'neon' : 'info'}
            />
          </GlassSurface>
        </FadeInView>

        <FadeInView index={2}>
          <GlassSurface style={styles.card}>
            <View style={styles.sectionTitle}>
              <View style={[styles.dot, { backgroundColor: TOKENS.colors.cyan }]} />
              <Text variant="md" weight="bold">
                {t('account.localConnection')}
              </Text>
            </View>
            <Text variant="sm" color="textSecondary" selectable>
              {t('account.graphqlUrl', { url: runtimeConfig.graphqlUrl })}
            </Text>
            <Text variant="sm" color="textSecondary" selectable>
              {t('account.restUrl', { url: runtimeConfig.apiBaseUrl })}
            </Text>
            <Text variant="sm" color="textSecondary" selectable>
              {t('account.wsUrl', { url: runtimeConfig.wsUrl })}
            </Text>
            <Text variant="sm" color="textSecondary">
              {demoCheckout ? t('account.demoCheckoutOn') : t('account.demoCheckoutOff')}
            </Text>
            <Text variant="xs" color="textSecondary">
              {t('account.androidUsbHint')}
            </Text>
            <Text variant="xs" color="textSecondary">
              {t('account.wifiHint')}
            </Text>
          </GlassSurface>
        </FadeInView>

        <FadeInView index={3}>
          <A11yButton label={t('account.logoutA11y')} onPress={onLogout} variant="danger">
            {t('account.logout')}
          </A11yButton>
        </FadeInView>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xl,
  },
  card: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.sm,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: TOKENS.colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    shadowColor: TOKENS.colors.violet,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 6,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
