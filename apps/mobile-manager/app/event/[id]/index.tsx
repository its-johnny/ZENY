/**
 * Event detail + edit screen.
 * Shows event info with inline edit form and publish/archive actions.
 * Task 41.3: event detail screen with edit.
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
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@apollo/client/react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  EVENT_QUERY,
  UPDATE_EVENT_MUTATION,
  PUBLISH_EVENT_MUTATION,
  ARCHIVE_EVENT_MUTATION,
} from '@zeny/api-client';

type UpdateForm = { title: string; description?: string };

type EventVisibility = 'draft' | 'published' | 'archived';

interface EventDetail {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  visibility: EventVisibility;
  venue: { id: string; name: string; address: string };
  company: { id: string; name: string };
}

const VISIBILITY_COLOR: Record<EventVisibility, string> = {
  draft: '#f59e0b',
  published: '#10b981',
  archived: '#9ca3af',
};

interface EventDetailData {
  event: EventDetail | null;
}

export default function EventDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, loading, refetch } = useQuery<EventDetailData>(EVENT_QUERY, {
    variables: { id },
    skip: !id,
  });

  const [updateEvent, { loading: updating }] = useMutation(UPDATE_EVENT_MUTATION);
  const [publishEvent, { loading: publishing }] = useMutation(PUBLISH_EVENT_MUTATION);
  const [archiveEvent, { loading: archiving }] = useMutation(ARCHIVE_EVENT_MUTATION);

  const event: EventDetail | null = data?.event ?? null;

  const updateSchema = z.object({
    title: z.string().min(1, t('eventForm.titleRequired')),
    description: z.string().optional(),
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<UpdateForm>({
    resolver: zodResolver(updateSchema),
    values: {
      title: event?.title ?? '',
      description: event?.description ?? '',
    },
  });

  const onSave = async (formData: UpdateForm) => {
    try {
      await updateEvent({
        variables: { eventId: id, input: { title: formData.title, description: formData.description } },
      });
      await refetch();
      Alert.alert(t('events.saved'), t('events.savedSuccess'));
    } catch {
      Alert.alert(t('common.error'), t('events.saveError'));
    }
  };

  const handlePublish = async () => {
    try {
      await publishEvent({ variables: { eventId: id } });
      await refetch();
    } catch {
      Alert.alert(t('common.error'), t('events.publishError'));
    }
  };

  const handleArchive = async () => {
    Alert.alert(t('events.archiveEvent'), t('events.archiveConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('events.archive'),
        style: 'destructive',
        onPress: async () => {
          try {
            await archiveEvent({ variables: { eventId: id } });
            await refetch();
          } catch {
            Alert.alert(t('common.error'), t('events.archiveError'));
          }
        },
      },
    ]);
  };

  if (loading || !event) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const startDate = new Date(event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View
          style={[
            styles.visibilityBadge,
            { backgroundColor: VISIBILITY_COLOR[event.visibility] + '22' },
          ]}
        >
          <Text style={[styles.visibilityText, { color: VISIBILITY_COLOR[event.visibility] }]}>
            {t(`events.${event.visibility}`)}
          </Text>
        </View>

        <Text style={styles.metaText}>{event.venue.name} \u00b7 {startDate}</Text>
        <Text style={styles.metaText}>{event.company.name}</Text>

        <Text style={styles.sectionTitle}>{t('events.editEvent')}</Text>

        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('eventForm.title')}</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                accessibilityLabel={t('events.eventTitle')}
              />
              {errors.title && (
                <Text style={styles.error} accessibilityRole="alert">
                  {errors.title.message}
                </Text>
              )}
            </View>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('eventForm.description')}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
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

        {isDirty && (
          <Pressable
            style={[styles.btn, styles.saveBtn, updating && styles.btnDisabled]}
            onPress={handleSubmit(onSave)}
            disabled={updating}
            accessibilityRole="button"
            accessibilityLabel={t('events.saveChanges')}
          >
            <Text style={styles.saveBtnText}>
              {updating ? t('events.saving') : t('events.saveChanges')}
            </Text>
          </Pressable>
        )}

        <Text style={styles.sectionTitle}>{t('events.visibility')}</Text>

        {event.visibility === 'draft' && (
          <Pressable
            style={[styles.btn, styles.publishBtn, publishing && styles.btnDisabled]}
            onPress={handlePublish}
            disabled={publishing}
            accessibilityRole="button"
            accessibilityLabel={t('events.publishEvent')}
          >
            <Text style={styles.publishBtnText}>
              {publishing ? t('events.publishing') : t('events.publishEvent')}
            </Text>
          </Pressable>
        )}

        {event.visibility === 'published' && (
          <Pressable
            style={[styles.btn, styles.archiveBtn, archiving && styles.btnDisabled]}
            onPress={handleArchive}
            disabled={archiving}
            accessibilityRole="button"
            accessibilityLabel={t('events.archiveEvent')}
          >
            <Text style={styles.archiveBtnText}>
              {archiving ? t('events.archiving') : t('events.archiveEvent')}
            </Text>
          </Pressable>
        )}

        <Text style={styles.sectionTitle}>{t('company.team')}</Text>

        <Pressable
          style={[styles.btn, styles.teamBtn]}
          onPress={() => router.push(`/event/${id}/scanner-tokens`)}
          accessibilityRole="button"
          accessibilityLabel={t('scannerTokens.title')}
        >
          <Text style={styles.teamBtnText}>🔑 {t('scannerTokens.title')}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  visibilityBadge: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  visibilityText: { fontSize: 12, fontWeight: '700' },
  metaText: { fontSize: 13, color: '#6b7280', marginBottom: 4 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
  },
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
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 10 },
  btnDisabled: { opacity: 0.6 },
  saveBtn: { backgroundColor: '#6366f1' },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  publishBtn: { backgroundColor: '#10b98122', borderWidth: 1, borderColor: '#10b981' },
  publishBtnText: { color: '#10b981', fontWeight: '700', fontSize: 15 },
  archiveBtn: { backgroundColor: '#9ca3af22', borderWidth: 1, borderColor: '#9ca3af' },
  archiveBtnText: { color: '#6b7280', fontWeight: '700', fontSize: 15 },
  teamBtn: { backgroundColor: '#6366f110', borderWidth: 1, borderColor: '#6366f1' },
  teamBtnText: { color: '#6366f1', fontWeight: '700', fontSize: 15 },
});
