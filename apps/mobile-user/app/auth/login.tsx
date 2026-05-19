import { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, router } from 'expo-router';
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
      <View style={styles.inner}>
        <Text style={styles.title}>ZENY</Text>
        <Text style={styles.subtitle}>{t('auth.accessAccount')}</Text>

        {/* OAuth Buttons */}
        <View style={styles.oauthSection}>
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
              style={styles.oauthButton}
              onPress={() => promptApple()}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel={t('auth.continueWithApple')}
            >
              <Ionicons name="logo-apple" size={20} color="#000" />
              <Text style={styles.oauthButtonText}>{t('auth.continueWithApple')}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t('auth.orEmail')}</Text>
          <View style={styles.dividerLine} />
        </View>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <TextInput
                style={[styles.input, errors.email && styles.inputError]}
                placeholder={t('auth.email')}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
              {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}
            </View>
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <TextInput
                style={[styles.input, errors.password && styles.inputError]}
                placeholder={t('auth.password')}
                secureTextEntry
                autoComplete="password"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
              {errors.password && <Text style={styles.error}>{errors.password.message}</Text>}
            </View>
          )}
        />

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

        <Pressable style={styles.link} onPress={() => router.push('/auth/register')}>
          <Text style={styles.linkText}>{t('auth.noAccount')}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  title: { fontSize: 36, fontWeight: '800', color: '#6366f1', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  oauthSection: { gap: 12, marginBottom: 20 },
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingVertical: 14,
    backgroundColor: '#fff',
  },
  oauthButtonText: { fontSize: 15, fontWeight: '600', color: '#374151' },
  divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#e5e7eb' },
  dividerText: { marginHorizontal: 12, color: '#9ca3af', fontSize: 13 },
  fieldGroup: { marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: '#f9fafb',
  },
  inputError: { borderColor: '#ef4444' },
  error: { color: '#ef4444', fontSize: 12, marginTop: 4, marginLeft: 4 },
  button: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { marginTop: 24, alignSelf: 'center' },
  linkText: { color: '#6366f1', fontSize: 14 },
});
