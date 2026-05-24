/**
 * Profile screen — shows current user info and logout button.
 */
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@apollo/client/react';
import { CURRENT_USER_QUERY, LOGOUT_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import {
  Screen,
  GlassSurface,
  Text,
  Button,
  TOKENS,
} from '@zeny/mobile-ui';

interface CurrentUser {
  id: string;
  username: string;
  email: string;
  globalRole: string;
}

interface CurrentUserData {
  currentUser: CurrentUser | null;
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { clearTokens } = useAuthStore();
  const { data, loading } = useQuery<CurrentUserData>(CURRENT_USER_QUERY);
  const [logout] = useMutation(LOGOUT_MUTATION);

  const handleLogout = async () => {
    Alert.alert(t('auth.logout'), t('profile.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.logoutAction'),
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
          } catch {
            // Ignore logout mutation errors — clear tokens regardless
          } finally {
            await clearTokens();
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator size="large" color={TOKENS.colors.cyan} />
      </Screen>
    );
  }

  const user: CurrentUser | null = data?.currentUser ?? null;

  return (
    <Screen style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text variant="xl" weight="bold" color="white" style={styles.avatarText}>
              {user?.username?.charAt(0).toUpperCase() ?? '?'}
            </Text>
          </View>
          <Text variant="lg" weight="bold" style={styles.username}>{user?.username ?? '-'}</Text>
          <Text variant="sm" color="textSecondary" style={styles.email}>{user?.email ?? '-'}</Text>
        </View>

        <GlassSurface style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text variant="sm" color="textSecondary">{t('profile.role')}</Text>
            <Text variant="sm" weight="semibold" color="cyan" style={styles.infoValue}>{user?.globalRole ?? '-'}</Text>
          </View>
        </GlassSurface>

        <Button
          variant="danger"
          onPress={handleLogout}
          style={styles.logoutBtn}
        >
          {t('auth.logout')}
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 0, backgroundColor: TOKENS.colors.background },
  scroll: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: TOKENS.colors.background },
  avatarContainer: { alignItems: 'center', marginBottom: 32, marginTop: 12 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: TOKENS.colors.violet,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    ...TOKENS.shadows.glow,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  avatarText: { lineHeight: Platform.OS === 'ios' ? 44 : 36 },
  username: { color: TOKENS.colors.white },
  email: { marginTop: 4 },
  infoCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 32,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoValue: { color: TOKENS.colors.white },
  logoutBtn: {
    height: 50,
    borderRadius: 12,
  },
});

