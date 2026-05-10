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
import { useLocalSearchParams } from 'expo-router';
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

const updateSchema = z.object({
  title: z.string().min(1, 'El titulo es obligatorio'),
  description: z.string().optional(),
});

type UpdateForm = z.infer<typeof updateSchema>;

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

const VISIBILITY_LABEL: Record<EventVisibility, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  archived: 'Archivado',
};

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, loading, refetch } = useQuery(EVENT_QUERY, {
    variables: { id },
    skip: !id,
  });

  const [updateEvent, { loading: updating }] = useMutation(UPDATE_EVENT_MUTATION);
  const [publishEvent, { loading: publishing }] = useMutation(PUBLISH_EVENT_MUTATION);
  const [archiveEvent, { loading: archiving }] = useMutation(ARCHIVE_EVENT_MUTATION);

  const event: EventDetail | null = data?.event ?? null;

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
        variables: { id, input: { title: formData.title, description: formData.description } },
      });
      await refetch();
      Alert.alert('Guardado', 'Evento actualizado correctamente.');
    } catch {
      Alert.alert('Error', 'No se pudo guardar el evento.');
    }
  };

  const handlePublish = async () => {
    try {
      await publishEvent({ variables: { id } });
      await refetch();
    } catch {
      Alert.alert('Error', 'No se pudo publicar el evento.');
    }
  };

  const handleArchive = async () => {
    Alert.alert('Archivar evento', '\u00bfSeguro que quieres archivar este evento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Archivar',
        style: 'destructive',
        onPress: async () => {
          try {
            await archiveEvent({ variables: { id } });
            await refetch();
          } catch {
            Alert.alert('Error', 'No se pudo archivar el evento.');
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
            {VISIBILITY_LABEL[event.visibility]}
          </Text>
        </View>

        <Text style={styles.metaText}>{event.venue.name} \u00b7 {startDate}</Text>
        <Text style={styles.metaText}>{event.company.name}</Text>

        <Text style={styles.sectionTitle}>Editar evento</Text>

        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>T\u00edtulo</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                accessibilityLabel="Titulo del evento"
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
              <Text style={styles.label}>Descripci\u00f3n</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                multiline
                numberOfLines={4}
                accessibilityLabel="Descripcion del evento"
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
            accessibilityLabel="Guardar cambios"
          >
            <Text style={styles.saveBtnText}>
              {updating ? 'Guardando\u2026' : 'Guardar cambios'}
            </Text>
          </Pressable>
        )}

        <Text style={styles.sectionTitle}>Visibilidad</Text>

        {event.visibility === 'draft' && (
          <Pressable
            style={[styles.btn, styles.publishBtn, publishing && styles.btnDisabled]}
            onPress={handlePublish}
            disabled={publishing}
            accessibilityRole="button"
            accessibilityLabel="Publicar evento"
          >
            <Text style={styles.publishBtnText}>
              {publishing ? 'Publicando\u2026' : 'Publicar evento'}
            </Text>
          </Pressable>
        )}

        {event.visibility === 'published' && (
          <Pressable
            style={[styles.btn, styles.archiveBtn, archiving && styles.btnDisabled]}
            onPress={handleArchive}
            disabled={archiving}
            accessibilityRole="button"
            accessibilityLabel="Archivar evento"
          >
            <Text style={styles.archiveBtnText}>
              {archiving ? 'Archivando\u2026' : 'Archivar evento'}
            </Text>
          </Pressable>
        )}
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
});
