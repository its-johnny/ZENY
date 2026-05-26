/**
 * Create event screen.
 * Task 41.3: event creation form.
 * Task 102.1: venue picker integration.
 * Requires MANAGER or COMPANY_ADMIN role (enforced by backend).
 */
import { useState } from 'react';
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
import { useMutation, useQuery } from '@apollo/client/react';
import { CREATE_EVENT_MUTATION, MY_COMPANY_QUERY } from '@zeny/api-client';
import { VenuePicker } from '@/components/manager/VenuePicker';

type CreateForm = {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  venueId: string;
};

interface MyCompanyData {
  myCompany: { id: string } | null;
}

interface CreateEventData {
  createEvent: { id: string } | null;
}

export default function CreateEventScreen() {
  const { t } = useTranslation();
  const [createEvent, { loading }] = useMutation<CreateEventData>(CREATE_EVENT_MUTATION);
  const { data: companyData } = useQuery<MyCompanyData>(MY_COMPANY_QUERY);
  const companyId: string = companyData?.myCompany?.id ?? '';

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

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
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

  const selectedVenueId = watch('venueId');
  const [selectedVenueName, setSelectedVenueName] = useState('');

  const onSubmit = async (data: CreateForm) => {
    try {
      const result = await createEvent({
        variables: {
          companyId,
          input: {
            title: data.title,
            description: data.description || null,
            startDate: new Date(data.startDate).toISOString(),
            endDate: new Date(data.endDate).toISOString(),
            venueId: data.venueId,
          },
        },
      });
      const newEventId = result.data?.createEvent?.id;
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

        {/* Title */}
        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('eventForm.title')}</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                placeholder={t('eventForm.eventNamePlaceholder')}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                accessibilityLabel={t('eventForm.title')}
              />
              {errors.title && (
                <Text style={styles.error} accessibilityRole="alert">
                  {errors.title.message}
                </Text>
              )}
            </View>
          )}
        />

        {/* Description */}
        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('eventForm.description')}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder={t('eventForm.descriptionPlaceholder')}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                multiline
                numberOfLines={4}
                accessibilityLabel={t('eventForm.description')}
              />
            </View>
          )}
        />

        {/* Start Date */}
        <Controller
          control={control}
          name="startDate"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('eventForm.startDate')}</Text>
              <TextInput
                style={[styles.input, errors.startDate && styles.inputError]}
                placeholder="2026-06-15"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                autoCapitalize="none"
                accessibilityLabel={t('eventForm.startDate')}
              />
              {errors.startDate && (
                <Text style={styles.error} accessibilityRole="alert">
                  {errors.startDate.message}
                </Text>
              )}
            </View>
          )}
        />

        {/* End Date */}
        <Controller
          control={control}
          name="endDate"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('eventForm.endDate')}</Text>
              <TextInput
                style={[styles.input, errors.endDate && styles.inputError]}
                placeholder="2026-06-15"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                autoCapitalize="none"
                accessibilityLabel={t('eventForm.endDate')}
              />
              {errors.endDate && (
                <Text style={styles.error} accessibilityRole="alert">
                  {errors.endDate.message}
                </Text>
              )}
            </View>
          )}
        />

        {/* Venue Picker */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>{t('eventForm.venue')}</Text>
          <VenuePicker
            companyId={companyId}
            selectedVenueId={selectedVenueId}
            selectedVenueName={selectedVenueName}
            onSelect={(venueId, venueName) => {
              setValue('venueId', venueId, { shouldValidate: true });
              setSelectedVenueName(venueName);
            }}
          />
          {errors.venueId && (
            <Text style={styles.error} accessibilityRole="alert">
              {errors.venueId.message}
            </Text>
          )}
        </View>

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
