import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@apollo/client/react';
import { CURRENT_USER_QUERY, UPDATE_PROFILE_MUTATION, UPLOAD_AVATAR_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { useUIStore } from '@/lib/stores/ui';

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
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.avatarSection}>
        <Pressable onPress={handleAvatarUpload} style={styles.avatarWrapper} disabled={uploading}>
          {uploading ? (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <ActivityIndicator color="#fff" />
            </View>
          ) : user?.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>
                {user?.username?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
          )}
          <View style={styles.avatarEdit}>
            <Text style={styles.avatarEditText}>✎</Text>
          </View>
        </Pressable>
        <Text style={styles.userName}>{user?.username}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('profile.user')}</Text>
        {editing ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.editInput}
              value={username}
              onChangeText={setUsername}
              autoFocus
              autoCapitalize="none"
            />
            <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>{t('common.save')}</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.fieldRow} onPress={handleEdit}>
            <Text style={styles.fieldValue}>{user?.username}</Text>
            <Text style={styles.fieldEdit}>{t('profile.edit')}</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('profile.email')}</Text>
        <View style={styles.fieldRow}>
          <Text style={styles.fieldValue}>{user?.email}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('profile.preferences')}</Text>

        {/* Language selector */}
        <View style={styles.fieldRow}>
          <Text style={styles.fieldValue}>{t('profile.language')}</Text>
          <View style={styles.segmentRow}>
            <Pressable
              style={[styles.segmentBtn, locale === 'es' && styles.segmentBtnActive]}
              onPress={() => setLocale('es')}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === 'es' }}
              accessibilityLabel={t('profile.spanish')}
            >
              <Text style={[styles.segmentText, locale === 'es' && styles.segmentTextActive]}>ES</Text>
            </Pressable>
            <Pressable
              style={[styles.segmentBtn, locale === 'en' && styles.segmentBtnActive]}
              onPress={() => setLocale('en')}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === 'en' }}
              accessibilityLabel={t('profile.english')}
            >
              <Text style={[styles.segmentText, locale === 'en' && styles.segmentTextActive]}>EN</Text>
            </Pressable>
          </View>
        </View>

        {/* Theme selector */}
        <View style={styles.fieldRow}>
          <Text style={styles.fieldValue}>{t('profile.theme')}</Text>
          <View style={styles.segmentRow}>
            {(['light', 'dark', 'system'] as const).map((t_) => (
              <Pressable
                key={t_}
                style={[styles.segmentBtn, theme === t_ && styles.segmentBtnActive]}
                onPress={() => setTheme(t_)}
                accessibilityRole="button"
                accessibilityState={{ selected: theme === t_ }}
                accessibilityLabel={t_}
              >
                <Text style={[styles.segmentText, theme === t_ && styles.segmentTextActive]}>
                  {t_ === 'light' ? '☀️' : t_ === 'dark' ? '🌙' : '⚙️'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Haptic toggle */}
        <Pressable style={styles.fieldRow} onPress={toggleHaptic} accessibilityRole="switch" accessibilityState={{ checked: hapticEnabled }}>
          <Text style={styles.fieldValue}>{t('profile.hapticFeedback')}</Text>
          <Text style={styles.fieldEdit}>{hapticEnabled ? '✓' : '✗'}</Text>
        </Pressable>
      </View>

      <Pressable style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>{t('auth.logout')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatarSection: { alignItems: 'center', paddingVertical: 32, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarPlaceholder: { backgroundColor: '#6366f1', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 36, fontWeight: '700', color: '#fff' },
  avatarEdit: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#6366f1', borderRadius: 14, width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  avatarEditText: { color: '#fff', fontSize: 14 },
  userName: { fontSize: 20, fontWeight: '700', color: '#111827' },
  userEmail: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  section: { backgroundColor: '#fff', marginTop: 16, paddingHorizontal: 20, paddingVertical: 4, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#f3f4f6' },
  sectionTitle: { fontSize: 12, color: '#9ca3af', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, paddingVertical: 12 },
  fieldRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#f9fafb' },
  fieldValue: { fontSize: 16, color: '#111827' },
  fieldEdit: { fontSize: 14, color: '#6366f1' },
  editRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f9fafb', gap: 8 },
  editInput: { flex: 1, borderWidth: 1, borderColor: '#6366f1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 },
  saveBtn: { backgroundColor: '#6366f1', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  saveBtnText: { color: '#fff', fontWeight: '600' },
  logoutBtn: { margin: 24, borderWidth: 1, borderColor: '#ef4444', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  logoutText: { color: '#ef4444', fontWeight: '600', fontSize: 16 },
  segmentRow: { flexDirection: 'row', gap: 4 },
  segmentBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#f3f4f6' },
  segmentBtnActive: { backgroundColor: '#6366f1' },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  segmentTextActive: { color: '#fff' },
});
