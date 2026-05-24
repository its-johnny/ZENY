import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@apollo/client/react';
import { CURRENT_USER_QUERY, UPDATE_PROFILE_MUTATION, UPLOAD_AVATAR_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { useUIStore } from '@/lib/stores/ui';
import { Screen, Text, Button, Input, GlassSurface, TOKENS } from '@zeny/mobile-ui';

interface CurrentUserData {
  currentUser: {
    id: string;
    username: string;
    email: string;
    avatarUrl: string | null;
  };
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { clearTokens } = useAuthStore();
  const { locale, setLocale, theme, setTheme, hapticEnabled, toggleHaptic } = useUIStore();
  const { data, loading, refetch } = useQuery<CurrentUserData>(CURRENT_USER_QUERY);
  const [updateProfile, { loading: saving }] = useMutation(UPDATE_PROFILE_MUTATION);
  const [uploadAvatar, { loading: uploading }] = useMutation(UPLOAD_AVATAR_MUTATION);
  const [username, setUsername] = useState('');
  const [editing, setEditing] = useState(false);

  const user = data?.currentUser;

  const handleEdit = () => {
    setUsername(user?.username ?? '');
    setEditing(true);
  };

  const handleSave = async () => {
    if (!username.trim()) return;
    try {
      await updateProfile({ variables: { input: { username: username.trim() } } });
      setEditing(false);
    } catch {
      Alert.alert(t('common.error'), t('profile.updateError'));
    }
  };

  const handleAvatarUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('profile.permissionsTitle'), t('profile.permissionsGallery'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? 'image/jpeg';

    try {
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: 'base64',
      });

      await uploadAvatar({
        variables: { content: base64, contentType: mimeType },
      });

      await refetch();
    } catch {
      Alert.alert(t('common.error'), t('profile.uploadError'));
    }
  };

  const handleLogout = () => {
    Alert.alert(t('profile.logoutConfirmTitle'), t('profile.logoutConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logoutConfirmBtn'), style: 'destructive', onPress: clearTokens },
    ]);
  };

  if (loading) {
    return (
      <Screen style={styles.centerScreen}>
        <ActivityIndicator size="large" color={TOKENS.colors.violet} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text variant="title" weight="bold" color="white">
            Profile
          </Text>
        </View>

        {/* Profile Info & Avatar */}
        <GlassSurface style={styles.avatarCard}>
          <Pressable onPress={handleAvatarUpload} style={styles.avatarWrapper} disabled={uploading}>
            {uploading ? (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <ActivityIndicator color={TOKENS.colors.white} />
              </View>
            ) : user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text variant="xxl" weight="bold" color="white">
                  {user?.username?.[0]?.toUpperCase() ?? '?'}
                </Text>
              </View>
            )}
            <View style={styles.avatarEdit}>
              <Text variant="xs" weight="bold" color="white">✎</Text>
            </View>
          </Pressable>
          <Text variant="xl" weight="bold" color="white" style={styles.userName}>
            {user?.username}
          </Text>
          <Text variant="sm" color="textSecondary" style={styles.userEmail}>
            {user?.email}
          </Text>
        </GlassSurface>

        {/* Account Details Section */}
        <View style={styles.sectionHeader}>
          <Text variant="xs" color="textMuted" weight="bold" style={styles.sectionTitle}>
            {t('profile.user').toUpperCase()}
          </Text>
        </View>

        <GlassSurface style={styles.fieldGroup}>
          {editing ? (
            <View style={styles.editRow}>
              <Input
                value={username}
                onChangeText={setUsername}
                style={styles.editInput}
              />
              <Button
                variant="neon"
                onPress={handleSave}
                loading={saving}
                style={styles.saveBtn}
              >
                {t('common.save')}
              </Button>
            </View>
          ) : (
            <Pressable style={styles.fieldRow} onPress={handleEdit}>
              <View>
                <Text variant="xs" color="textMuted">USERNAME</Text>
                <Text variant="md" color="white" style={styles.fieldValue}>{user?.username}</Text>
              </View>
              <Text variant="sm" color="magenta" weight="semibold">{t('profile.edit')}</Text>
            </Pressable>
          )}

          <View style={styles.separator} />

          <View style={styles.fieldRow}>
            <View>
              <Text variant="xs" color="textMuted">{t('profile.email').toUpperCase()}</Text>
              <Text variant="md" color="white" style={styles.fieldValue}>{user?.email}</Text>
            </View>
          </View>
        </GlassSurface>

        {/* Preferences Section */}
        <View style={styles.sectionHeader}>
          <Text variant="xs" color="textMuted" weight="bold" style={styles.sectionTitle}>
            {t('profile.preferences').toUpperCase()}
          </Text>
        </View>

        <GlassSurface style={styles.fieldGroup}>
          {/* Language Selector */}
          <View style={styles.fieldRow}>
            <View>
              <Text variant="md" color="white">Language</Text>
              <Text variant="xs" color="textMuted">Choose app language</Text>
            </View>
            <View style={styles.segmentRow}>
              <Pressable
                style={[styles.segmentBtn, locale === 'es' && styles.segmentBtnActive]}
                onPress={() => setLocale('es')}
              >
                <Text variant="xs" weight="bold" color={locale === 'es' ? 'white' : 'textSecondary'}>
                  ES
                </Text>
              </Pressable>
              <Pressable
                style={[styles.segmentBtn, locale === 'en' && styles.segmentBtnActive]}
                onPress={() => setLocale('en')}
              >
                <Text variant="xs" weight="bold" color={locale === 'en' ? 'white' : 'textSecondary'}>
                  EN
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.separator} />

          {/* Theme Selector */}
          <View style={styles.fieldRow}>
            <View>
              <Text variant="md" color="white">App Theme</Text>
              <Text variant="xs" color="textMuted">Visual mode preference</Text>
            </View>
            <View style={styles.segmentRow}>
              {(['light', 'dark', 'system'] as const).map((t_) => (
                <Pressable
                  key={t_}
                  style={[styles.segmentBtn, theme === t_ && styles.segmentBtnActive]}
                  onPress={() => setTheme(t_)}
                >
                  <Text variant="xs" weight="bold">
                    {t_ === 'light' ? '☀️' : t_ === 'dark' ? '🌙' : '⚙️'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.separator} />

          {/* Haptic Switch */}
          <Pressable style={styles.fieldRow} onPress={toggleHaptic}>
            <View>
              <Text variant="md" color="white">Haptic Feedback</Text>
              <Text variant="xs" color="textMuted">Vibrate on interactions</Text>
            </View>
            <View style={[styles.toggleState, hapticEnabled && styles.toggleStateActive]}>
              <Text variant="xs" weight="bold" color={hapticEnabled ? 'white' : 'textSecondary'}>
                {hapticEnabled ? 'ON' : 'OFF'}
              </Text>
            </View>
          </Pressable>
        </GlassSurface>

        <Button variant="danger" onPress={handleLogout} style={styles.logoutBtn}>
          {t('auth.logout')}
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: TOKENS.spacing.lg,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xxl,
  },
  centerScreen: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: TOKENS.spacing.lg,
  },
  avatarCard: {
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.xl,
    marginBottom: TOKENS.spacing.lg,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: TOKENS.spacing.md,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarPlaceholder: {
    backgroundColor: TOKENS.colors.violet,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEdit: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: TOKENS.colors.magenta,
    borderRadius: 14,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: TOKENS.colors.background,
  },
  userName: {
    marginBottom: 4,
  },
  userEmail: {
    opacity: 0.8,
  },
  sectionHeader: {
    paddingHorizontal: TOKENS.spacing.xs,
    marginBottom: TOKENS.spacing.sm,
  },
  sectionTitle: {
    letterSpacing: 1,
  },
  fieldGroup: {
    padding: 0,
    marginBottom: TOKENS.spacing.lg,
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.md,
    paddingHorizontal: TOKENS.spacing.md,
  },
  fieldValue: {
    marginTop: 4,
  },
  separator: {
    height: 1,
    backgroundColor: TOKENS.colors.border,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.sm,
  },
  editInput: {
    flex: 1,
    marginBottom: 0,
  },
  saveBtn: {
    height: 48,
  },
  logoutBtn: {
    marginTop: TOKENS.spacing.md,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 3,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  segmentBtn: {
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 6,
    borderRadius: TOKENS.radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: TOKENS.colors.violet,
  },
  toggleState: {
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: 4,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  toggleStateActive: {
    backgroundColor: TOKENS.colors.success + '20',
    borderWidth: 1,
    borderColor: TOKENS.colors.success + '40',
  },
});

