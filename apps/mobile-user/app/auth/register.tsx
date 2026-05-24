import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { REGISTER_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { Screen, GlassSurface, Text, Button, Input, TOKENS } from '@zeny/mobile-ui';

function useRegisterSchema() {
  const { t } = useTranslation();
  return z.object({
    username: z.string().min(2, t('auth.minChars', { count: 2 })),
    email: z.string().email(t('auth.invalidEmail')),
    password: z.string().min(8, t('auth.minChars', { count: 8 })),
    confirmPassword: z.string(),
  }).refine((data) => data.password === data.confirmPassword, {
    message: t('auth.passwordsNoMatch'),
    path: ['confirmPassword'],
  });
}

type RegisterForm = z.infer<ReturnType<typeof useRegisterSchema>>;

interface RegisterData {
  register: { accessToken: string; refreshToken: string };
}

export default function RegisterScreen() {
  const { t } = useTranslation();
  const { setTokens } = useAuthStore();
  const [register, { loading }] = useMutation<RegisterData>(REGISTER_MUTATION);
  const registerSchema = useRegisterSchema();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (data: RegisterForm) => {
    try {
      const result = await register({
        variables: {
          input: { username: data.username, email: data.email, password: data.password },
        },
      });
      const { accessToken, refreshToken } = result.data!.register;
      await setTokens(accessToken, refreshToken);
    } catch {
      Alert.alert(t('common.error'), t('auth.registerError'));
    }
  };

  const fields = [
    { name: 'username' as const, label: t('auth.username'), placeholder: 'johndoe', secure: false, keyboardType: 'default' as const },
    { name: 'email' as const, label: t('auth.email'), placeholder: 'tu@email.com', secure: false, keyboardType: 'email-address' as const },
    { name: 'password' as const, label: t('auth.password'), placeholder: '••••••••', secure: true, keyboardType: 'default' as const },
    { name: 'confirmPassword' as const, label: t('auth.confirmPassword'), placeholder: '••••••••', secure: true, keyboardType: 'default' as const },
  ];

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
            <Text variant="sm" color="textSecondary" style={styles.subtitle}>{t('auth.createAccount')}</Text>
          </View>

          {/* Form Card */}
          <GlassSurface style={styles.card}>
            {fields.map(({ name, label, placeholder, secure, keyboardType }) => (
              <Controller
                key={name}
                control={control}
                name={name}
                render={({ field: { onChange, value } }) => (
                  <View style={styles.fieldGroup}>
                    <Text variant="xs" weight="semibold" color="textSecondary" style={styles.label}>
                      {label}
                    </Text>
                    <Input
                      placeholder={placeholder}
                      secureTextEntry={secure}
                      keyboardType={keyboardType}
                      onChangeText={onChange}
                      value={value}
                      style={errors[name] ? styles.inputError : undefined}
                    />
                    {errors[name] && (
                      <Text variant="xs" color="error" style={styles.error}>{errors[name]?.message}</Text>
                    )}
                  </View>
                )}
              />
            ))}

            {/* Register Button */}
            <Button
              variant="neon"
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              style={styles.button}
            >
              {t('auth.createAccountBtn')}
            </Button>
          </GlassSurface>

          {/* Footer Link */}
          <Button
            variant="glass"
            onPress={() => router.push('/auth/login')}
            style={styles.linkButton}
          >
            <Text variant="sm" color="textSecondary">
              {t('auth.hasAccount')}{' '}
              <Text variant="sm" weight="bold" color="cyan">{t('auth.login')}</Text>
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

