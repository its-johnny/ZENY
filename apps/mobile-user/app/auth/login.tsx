import { useEffect } from 'react';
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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { LOGIN_MUTATION, LOGIN_WITH_OAUTH_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { useGoogleAuth, useAppleAuth, redirectUri } from '@/lib/auth/oauth';

function useLoginSchema() {
  const { t } = useTranslation();
  return z.object({
    email: z.string().email(t('auth.invalidEmail')),
    password: z.string().min(6, t('auth.minChars', { count: 6 })),
  });
}

type LoginForm = z.infer<ReturnType<typeof useLoginSchema>>;

interface LoginData {
  login: { accessToken: string; refreshToken: string };
}

interface LoginWithOAuthData {
  loginWithOAuth: { accessToken: string; refreshToken: string };
}

export default function LoginScreen() {
  const { t } = useTranslation();
  const { setTokens } = useAuthStore();
  const [login, { loading }] = useMutation<LoginData>(LOGIN_MUTATION);
  const [loginWithOAuth, { loading: oauthLoading }] = useMutation<LoginWithOAuthData>(LOGIN_WITH_OAUTH_MUTATION);
  const loginSchema = useLoginSchema();

  const { response: googleResponse, promptAsync: promptGoogle } = useGoogleAuth();
  const { response: appleResponse, promptAsync: promptApple } = useAppleAuth();

  const handleOAuthResponse = async (provider: 'google' | 'apple', code: string) => {
    try {
      const result = await loginWithOAuth({
        variables: { input: { provider, code, redirectUri } },
      });
      const { accessToken, refreshToken } = result.data!.loginWithOAuth;
      await setTokens(accessToken, refreshToken);
    } catch {
      Alert.alert(t('common.error'), t('auth.loginError'));
    }
  };

  useEffect(() => {
    if (googleResponse?.type === 'success' && googleResponse.params.code) {
      handleOAuthResponse('google', googleResponse.params.code);
    }
  }, [googleResponse]);

  useEffect(() => {
    if (appleResponse?.type === 'success' && appleResponse.params.code) {
      handleOAuthResponse('apple', appleResponse.params.code);
    }
  }, [appleResponse]);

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
      Alert.alert(t('common.error'), t('auth.loginError'));
    }
  };

  const isLoading = loading || oauthLoading;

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
            <Text style={styles.logo}>Z</Text>
          </View>
          <Text style={styles.title}>ZENY</Text>
          <Text style={styles.subtitle}>{t('auth.accessAccount')}</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          {/* OAuth Buttons */}
          <Pressable
            style={styles.oauthButton}
            onPress={() => promptGoogle()}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel={t('auth.continueWithGoogle')}
          >
            <Ionicons name="logo-google" size={20} color="#4285F4" />
            <Text style={styles.oauthButtonText}>{t('auth.continueWithGoogle')}</Text>
          </Pressable>

          {Platform.OS === 'ios' && (
            <Pressable
              style={[styles.oauthButton, styles.appleButton]}
              onPress={() => promptApple()}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel={t('auth.continueWithApple')}
            >
              <Ionicons name="logo-apple" size={20} color="#fff" />
              <Text style={[styles.oauthButtonText, styles.appleButtonText]}>
                {t('auth.continueWithApple')}
              </Text>
            </Pressable>
          )}

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t('auth.orEmail')}</Text>
            <View style={styles.dividerLine} />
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
                    placeholder="tu@email.com"
                    placeholderTextColor="#9ca3af"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                </View>
                {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}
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
                  />
                </View>
                {errors.password && <Text style={styles.error}>{errors.password.message}</Text>}
              </View>
            )}
          />

          {/* Login Button */}
          <Pressable
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{t('auth.login')}</Text>
            )}
          </Pressable>
        </View>

        {/* Footer Link */}
        <Pressable style={styles.link} onPress={() => router.push('/auth/register')}>
          <Text style={styles.linkText}>
            {t('auth.noAccount')}{' '}
            <Text style={styles.linkTextBold}>{t('auth.createAccountBtn')}</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0a1e' },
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
  logo: { fontSize: 32, fontWeight: '900', color: '#fff' },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#a78bfa', opacity: 0.8 },
  card: {
    backgroundColor: '#1a1230',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(123, 47, 190, 0.2)',
  },
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingVertical: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 12,
  },
  appleButton: { backgroundColor: '#000', borderColor: '#333' },
  oauthButtonText: { fontSize: 15, fontWeight: '600', color: '#e5e7eb' },
  appleButtonText: { color: '#fff' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  dividerText: { marginHorizontal: 12, color: '#6b7280', fontSize: 13 },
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
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { marginTop: 24, alignSelf: 'center' },
  linkText: { color: '#9ca3af', fontSize: 14 },
  linkTextBold: { color: '#a78bfa', fontWeight: '600' },
});
