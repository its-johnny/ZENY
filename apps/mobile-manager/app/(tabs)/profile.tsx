/**
 * Profile screen — shows current user info and logout button.
 */
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@apollo/client/react';
import { CURRENT_USER_QUERY, LOGOUT_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';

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
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const user: CurrentUser | null = data?.currentUser ?? null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.avatarContainer}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.username?.charAt(0).toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={styles.username}>{user?.username ?? '-'}</Text>
        <Text style={styles.email}>{user?.email ?? '-'}</Text>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.role')}</Text>
          <Text style={styles.infoValue}>{user?.globalRole ?? '-'}</Text>
        </View>
      </View>

      <Pressable
        style={styles.logoutBtn}
        onPress={handleLogout}
        accessibilityRole="button"
        accessibilityLabel={t('auth.logout')}
      >
        <Text style={styles.logoutBtnText}>{t('auth.logout')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 24, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatarContainer: { alignItems: 'center', marginBottom: 32 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: '#fff' },
  username: { fontSize: 22, fontWeight: '700', color: '#111827' },
  email: { fontSize: 14, color: '#9ca3af', marginTop: 4 },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  infoLabel: { fontSize: 14, color: '#6b7280' },
  infoValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  logoutBtn: {
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  logoutBtnText: { color: '#ef4444', fontWeight: '700', fontSize: 16 },
});
