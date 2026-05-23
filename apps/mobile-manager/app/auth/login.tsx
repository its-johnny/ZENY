/**
 * Manager login screen.
 * Only users with MANAGER or COMPANY_ADMIN role can use this app meaningfully.
 * The backend enforces role checks — the app just authenticates and redirects.
 */
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { LOGIN_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';

type LoginForm = { email: string; password: string };

interface LoginData {
  login: { accessToken: string; refreshToken: string };
}

export default function LoginScreen() {
  const { t } = useTranslation();
  const { setTokens } = useAuthStore();
  const [login, { loading }] = useMutation<LoginData>(LOGIN_MUTATION);

  const loginSchema = z.object({
    email: z.string().email(t('auth.invalidEmail')),
    password: z.string().min(6, t('auth.minChars', { count: 6 })),
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      const result = await login({
        variables: { input: { email: data.email, password: data.password } },
      });
      const { accessToken, refreshToken } = result.data!.login;
      await setTokens(accessToken, refreshToken);
    } catch {
      Alert.alert(t('common.error'), t('auth.invalidCredentials'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="scan-outline" size={32} color="#fff" />
          </View>
          <Text style={styles.title}>ZENY Manager</Text>
          <Text style={styles.subtitle}>{t('auth.managementPanel')}</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          {/* Badge */}
          <View style={styles.badge}>
            <Ionicons name="shield-checkmark" size={14} color="#7B2FBE" />
            <Text style={styles.badgeText}>Panel de gestión</Text>
          </View>

          {/* Email Field */}
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('auth.email')}</Text>
                <View style={[styles.inputContainer, errors.email && styles.inputContainerError]}>
                  <Ionicons name="mail-outline" size={18} color="#9ca3af" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="manager@empresa.com"
                    placeholderTextColor="#9ca3af"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    accessibilityLabel={t('auth.email')}
                  />
                </View>
                {errors.email && (
                  <Text style={styles.error} accessibilityRole="alert">
                    {errors.email.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Password Field */}
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('auth.password')}</Text>
                <View style={[styles.inputContainer, errors.password && styles.inputContainerError]}>
                  <Ionicons name="lock-closed-outline" size={18} color="#9ca3af" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry
                    autoComplete="password"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    accessibilityLabel={t('auth.password')}
                  />
                </View>
                {errors.password && (
                  <Text style={styles.error} accessibilityRole="alert">
                    {errors.password.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Login Button */}
          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={t('auth.enter')}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.buttonText}>{t('auth.enter')}</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </View>
            )}
          </Pressable>
        </View>

        {/* Footer */}
        <Text style={styles.footerText}>
          Acceso exclusivo para gestores de eventos
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0e1a' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 40 },
  header: { alignItems: 'center', marginBottom: 32 },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#7B2FBE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#7B2FBE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#a78bfa', opacity: 0.8 },
  card: {
    backgroundColor: '#141928',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(123, 47, 190, 0.2)',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(123, 47, 190, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 20,
  },
  badgeText: { fontSize: 12, fontWeight: '600', color: '#a78bfa' },
  fieldGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#c4b5fd', marginBottom: 6, marginLeft: 2 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 14,
  },
  inputContainerError: { borderColor: '#ef4444' },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#f3f4f6',
  },
  error: { color: '#f87171', fontSize: 12, marginTop: 4, marginLeft: 4 },
  button: {
    backgroundColor: '#7B2FBE',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#7B2FBE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  footerText: { color: '#6b7280', fontSize: 12, textAlign: 'center', marginTop: 24 },
});
