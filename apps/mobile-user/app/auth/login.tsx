import { useEffect } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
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
import { Screen, GlassSurface, Text, Button, Input, TOKENS } from '@zeny/mobile-ui';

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
    <Screen style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <GlassSurface style={styles.logoContainer}>
              <Text variant="title" weight="bold" color="white" style={styles.logo}>Z</Text>
            </GlassSurface>
            <Text variant="xxl" weight="bold" style={styles.title}>ZENY</Text>
            <Text variant="sm" color="textSecondary" style={styles.subtitle}>{t('auth.accessAccount')}</Text>
          </View>

          {/* Form Card */}
          <GlassSurface style={styles.card}>
            {/* OAuth Buttons */}
            <Button
              variant="glass"
              onPress={() => promptGoogle()}
              loading={isLoading}
              style={styles.oauthButton}
            >
              <Ionicons name="logo-google" size={18} color="#4285F4" style={styles.oauthIcon} />
              {t('auth.continueWithGoogle')}
            </Button>

            {Platform.OS === 'ios' && (
              <Button
                variant="glass"
                onPress={() => promptApple()}
                loading={isLoading}
                style={[styles.oauthButton, styles.appleButton]}
              >
                <Ionicons name="logo-apple" size={18} color="#fff" style={styles.oauthIcon} />
                {t('auth.continueWithApple')}
              </Button>
            )}

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text variant="xs" color="textMuted" style={styles.dividerText}>{t('auth.orEmail')}</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Email Field */}
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldGroup}>
                  <Text variant="xs" weight="semibold" color="textSecondary" style={styles.label}>
                    {t('auth.email')}
                  </Text>
                  <Input
                    placeholder="tu@email.com"
                    keyboardType="email-address"
                    onChangeText={onChange}
                    value={value}
                    style={errors.email ? styles.inputError : undefined}
                  />
                  {errors.email && <Text variant="xs" color="error" style={styles.error}>{errors.email.message}</Text>}
                </View>
              )}
            />

            {/* Password Field */}
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldGroup}>
                  <Text variant="xs" weight="semibold" color="textSecondary" style={styles.label}>
                    {t('auth.password')}
                  </Text>
                  <Input
                    placeholder="••••••••"
                    secureTextEntry
                    onChangeText={onChange}
                    value={value}
                    style={errors.password ? styles.inputError : undefined}
                  />
                  {errors.password && <Text variant="xs" color="error" style={styles.error}>{errors.password.message}</Text>}
                </View>
              )}
            />

            {/* Login Button */}
            <Button
              variant="neon"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              style={styles.button}
            >
              {t('auth.login')}
            </Button>
          </GlassSurface>

          {/* Footer Link */}
          <Button
            variant="glass"
            onPress={() => router.push('/auth/register')}
            style={styles.linkButton}
          >
            <Text variant="sm" color="textSecondary">
              {t('auth.noAccount')}{' '}
              <Text variant="sm" weight="bold" color="cyan">{t('auth.createAccountBtn')}</Text>
            </Text>
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 0,
    backgroundColor: TOKENS.colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderColor: TOKENS.colors.borderActive,
    backgroundColor: 'rgba(123, 47, 190, 0.1)',
  },
  logo: {
    lineHeight: Platform.OS === 'ios' ? 44 : 36,
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    opacity: 0.8,
  },
  card: {
    padding: 24,
    borderRadius: TOKENS.radii.xl,
    borderColor: TOKENS.colors.border,
  },
  oauthButton: {
    marginBottom: 12,
    height: 48,
  },
  oauthIcon: {
    marginRight: 8,
  },
  appleButton: {
    backgroundColor: '#000',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: TOKENS.colors.border,
  },
  dividerText: {
    marginHorizontal: 12,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  label: {
    marginBottom: 6,
    marginLeft: 2,
  },
  inputError: {
    borderColor: TOKENS.colors.error,
  },
  error: {
    marginTop: 4,
    marginLeft: 4,
  },
  button: {
    marginTop: 8,
    height: 50,
  },
  linkButton: {
    marginTop: 24,
    alignSelf: 'center',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
});

