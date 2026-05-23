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
    { name: 'username' as const, label: t('auth.username'), placeholder: 'johndoe', icon: 'person-outline' as const, secure: false, keyboardType: 'default' as const },
    { name: 'email' as const, label: t('auth.email'), placeholder: 'tu@email.com', icon: 'mail-outline' as const, secure: false, keyboardType: 'email-address' as const },
    { name: 'password' as const, label: t('auth.password'), placeholder: '••••••••', icon: 'lock-closed-outline' as const, secure: true, keyboardType: 'default' as const },
    { name: 'confirmPassword' as const, label: t('auth.confirmPassword'), placeholder: '••••••••', icon: 'shield-checkmark-outline' as const, secure: true, keyboardType: 'default' as const },
  ];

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
          <Text style={styles.subtitle}>{t('auth.createAccount')}</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          {fields.map(({ name, label, placeholder, icon, secure, keyboardType }) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>{label}</Text>
                  <View style={[styles.inputContainer, errors[name] && styles.inputContainerError]}>
                    <Ionicons name={icon} size={18} color="#9ca3af" style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder={placeholder}
                      placeholderTextColor="#9ca3af"
                      secureTextEntry={secure}
                      keyboardType={keyboardType}
                      autoCapitalize="none"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                    />
                  </View>
                  {errors[name] && (
                    <Text style={styles.error}>{errors[name]?.message}</Text>
                  )}
                </View>
              )}
            />
          ))}

          {/* Register Button */}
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
        </View>

        {/* Footer Link */}
        <Pressable style={styles.link} onPress={() => router.push('/auth/login')}>
          <Text style={styles.linkText}>
            {t('auth.hasAccount')}{' '}
            <Text style={styles.linkTextBold}>{t('auth.login')}</Text>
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
