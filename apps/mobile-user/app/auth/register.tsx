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
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { REGISTER_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';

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
    { name: 'username' as const, placeholder: t('auth.username'), secure: false, keyboardType: 'default' as const },
    { name: 'email' as const, placeholder: t('auth.email'), secure: false, keyboardType: 'email-address' as const },
    { name: 'password' as const, placeholder: t('auth.password'), secure: true, keyboardType: 'default' as const },
    { name: 'confirmPassword' as const, placeholder: t('auth.confirmPassword'), secure: true, keyboardType: 'default' as const },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>ZENY</Text>
        <Text style={styles.subtitle}>{t('auth.createAccount')}</Text>

        {fields.map(({ name, placeholder, secure, keyboardType }) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.fieldGroup}>
                <TextInput
                  style={[styles.input, errors[name] && styles.inputError]}
                  placeholder={placeholder}
                  secureTextEntry={secure}
                  keyboardType={keyboardType}
                  autoCapitalize="none"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
                {errors[name] && (
                  <Text style={styles.error}>{errors[name]?.message}</Text>
                )}
              </View>
            )}
          />
        ))}

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{t('auth.createAccountBtn')}</Text>
          )}
        </Pressable>

        <Pressable style={styles.link} onPress={() => router.push('/auth/login')}>
          <Text style={styles.linkText}>{t('auth.hasAccount')}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 32 },
  title: { fontSize: 36, fontWeight: '800', color: '#6366f1', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 32 },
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
