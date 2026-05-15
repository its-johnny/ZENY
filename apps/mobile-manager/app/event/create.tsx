/**
 * Create event screen.
 * Task 41.3: event creation form.
 * Requires MANAGER or COMPANY_ADMIN role (enforced by backend).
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
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { CREATE_EVENT_MUTATION } from '@zeny/api-client';

type CreateForm = {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  venueId: string;
};

export default function CreateEventScreen() {
  const { t } = useTranslation();
  const [createEvent, { loading }] = useMutation(CREATE_EVENT_MUTATION);

  const createSchema = z.object({
    title: z.string().min(1, t('eventForm.titleRequired')),
    description: z.string().optional(),
    startDate: z
      .string()
      .min(1, t('eventForm.startDateRequired'))
      .regex(/^\d{4}-\d{2}-\d{2}$/, t('eventForm.dateFormat')),
    endDate: z
      .string()
      .min(1, t('eventForm.endDateRequired'))
      .regex(/^\d{4}-\d{2}-\d{2}$/, t('eventForm.dateFormat')),
    venueId: z.string().min(1, t('eventForm.venueIdRequired')),
  });

  const FIELDS: Array<{
    name: keyof CreateForm;
    label: string;
    placeholder: string;
    multiline?: boolean;
  }> = [
    { name: 'title', label: t('eventForm.title'), placeholder: t('eventForm.eventNamePlaceholder') },
    {
      name: 'description',
      label: t('eventForm.description'),
      placeholder: t('eventForm.descriptionPlaceholder'),
      multiline: true,
    },
    { name: 'startDate', label: t('eventForm.startDate'), placeholder: '2026-06-15' },
    { name: 'endDate', label: t('eventForm.endDate'), placeholder: '2026-06-15' },
    { name: 'venueId', label: t('eventForm.venueId'), placeholder: t('eventForm.venueIdPlaceholder') },
  ];

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      title: '',
      description: '',
      startDate: '',
      endDate: '',
      venueId: '',
    },
  });

  const onSubmit = async (data: CreateForm) => {
    try {
      const result = await createEvent({
        variables: {
          input: {
            title: data.title,
            description: data.description || null,
            startDate: new Date(data.startDate).toISOString(),
            endDate: new Date(data.endDate).toISOString(),
            venueId: data.venueId,
          },
        },
      });
      const newEventId = result.data?.createEvent?.event?.id;
      if (newEventId) {
        router.replace(`/event/${newEventId}`);
      } else {
        router.back();
      }
    } catch {
      Alert.alert(t('common.error'), t('events.createError'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>{t('events.newEvent')}</Text>

        {FIELDS.map(({ name, label, placeholder, multiline }) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{label}</Text>
                <TextInput
                  style={[
                    styles.input,
                    multiline && styles.textArea,
                    errors[name] && styles.inputError,
                  ]}
                  placeholder={placeholder}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  multiline={multiline}
                  numberOfLines={multiline ? 4 : 1}
                  autoCapitalize="none"
                  accessibilityLabel={label}
                />
                {errors[name] && (
                  <Text style={styles.error} accessibilityRole="alert">
                    {errors[name]?.message}
                  </Text>
                )}
              </View>
            )}
          />
        ))}

        <Pressable
          style={[styles.submitBtn, loading && styles.btnDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel={t('events.create')}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>{t('events.create')}</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 24 },
  fieldGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#fff',
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  inputError: { borderColor: '#ef4444' },
  error: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  submitBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
