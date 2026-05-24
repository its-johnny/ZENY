/**
 * Manager login screen.
 * Only users with MANAGER or COMPANY_ADMIN role can use this app meaningfully.
 * The backend enforces role checks — the app just authenticates and redirects.
 */
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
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
import { Screen, Text, Button, Input, GlassSurface, Badge, TOKENS } from '@zeny/mobile-ui';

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
    <Screen style={styles.screen}>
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
              <Ionicons name="scan-outline" size={32} color={TOKENS.colors.white} />
            </View>
            <Text variant="xxl" weight="bold" color="white" style={styles.title}>
              ZENY Manager
            </Text>
            <Text variant="sm" color="textSecondary" style={styles.subtitle}>
              {t('auth.managementPanel')}
            </Text>
          </View>

          {/* Form Card */}
          <GlassSurface style={styles.card}>
            {/* Badge */}
            <Badge label="COMPANY CONTROL" type="neon" style={styles.badge} />

            {/* Email Field */}
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldGroup}>
                  <Text variant="xs" color="textSecondary" weight="semibold" style={styles.label}>
                    {t('auth.email').toUpperCase()}
                  </Text>
                  <Input
                    placeholder="manager@empresa.com"
                    keyboardType="email-address"
                    onChangeText={onChange}
                    value={value}
                    style={errors.email ? styles.inputError : undefined}
                  />
                  {errors.email && (
                    <Text variant="xs" color="error" style={styles.error} accessibilityRole="alert">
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
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldGroup}>
                  <Text variant="xs" color="textSecondary" weight="semibold" style={styles.label}>
                    {t('auth.password').toUpperCase()}
                  </Text>
                  <Input
                    placeholder="••••••••"
                    secureTextEntry
                    onChangeText={onChange}
                    value={value}
                    style={errors.password ? styles.inputError : undefined}
                  />
                  {errors.password && (
                    <Text variant="xs" color="error" style={styles.error} accessibilityRole="alert">
                      {errors.password.message}
                    </Text>
                  )}
                </View>
              )}
            />

            {/* Login Button */}
            <Button
              variant="neon"
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              style={styles.button}
            >
              <View style={styles.buttonContent}>
                <Text variant="md" weight="bold" color="white">
                  {t('auth.enter')}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={TOKENS.colors.white} />
              </View>
            </Button>
          </GlassSurface>

          {/* Footer */}
          <Text variant="xs" color="textMuted" style={styles.footerText}>
            Acceso exclusivo para gestores de eventos
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: TOKENS.spacing.xl,
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: TOKENS.radii.lg,
    backgroundColor: TOKENS.colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: TOKENS.spacing.md,
    shadowColor: TOKENS.colors.violet,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    opacity: 0.8,
  },
  card: {
    padding: TOKENS.spacing.lg,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  badge: {
    marginBottom: TOKENS.spacing.lg,
  },
  fieldGroup: {
    marginBottom: TOKENS.spacing.md,
  },
  label: {
    marginBottom: TOKENS.spacing.xs,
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
    marginTop: TOKENS.spacing.sm,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    textAlign: 'center',
    marginTop: TOKENS.spacing.xl,
  },
});

