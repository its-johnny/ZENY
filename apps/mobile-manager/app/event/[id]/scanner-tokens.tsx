/**
 * Scanner Token management screen.
 * Lists, creates, and revokes scanner tokens for an event.
 * Task 111.11: Scanner Token management UI.
 *
 * Uses CREATE_SCANNER_TOKEN_MUTATION, SCANNER_TOKENS_QUERY,
 * REVOKE_SCANNER_TOKEN_MUTATION from @zeny/api-client.
 * Shows raw token only once on creation (copy-to-clipboard).
 */
import { useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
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
import * as Clipboard from 'expo-clipboard';
import {
  SCANNER_TOKENS_QUERY,
  CREATE_SCANNER_TOKEN_MUTATION,
  REVOKE_SCANNER_TOKEN_MUTATION,
} from '@zeny/api-client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ScannerToken {
  id: string;
  label: string;
  entranceZone: string | null;
  validFrom: string;
  validUntil: string;
  revokedAt: string | null;
  scanCount: number;
  lastUsedAt: string | null;
}

interface CreateTokenForm {
  label: string;
  entranceZone?: string;
  validFrom: string;
  validUntil: string;
}

// ---------------------------------------------------------------------------
// Token Card
// ---------------------------------------------------------------------------

function TokenCard({
  token,
  onRevoke,
  revoking,
}: {
  token: ScannerToken;
  onRevoke: (id: string) => void;
  revoking: boolean;
}) {
  const { t } = useTranslation();
  const isRevoked = !!token.revokedAt;

  const lastUsedText = token.lastUsedAt
    ? t('scannerTokens.lastUsed', {
        time: new Date(token.lastUsedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      })
    : t('scannerTokens.neverUsed');

  return (
    <View
      style={[styles.tokenCard, isRevoked && styles.tokenCardRevoked]}
      accessibilityRole="text"
      accessibilityLabel={`${token.label}, ${isRevoked ? t('scannerTokens.revoked') : t('scannerTokens.active')}`}
    >
      <View style={styles.tokenCardHeader}>
        <View style={styles.tokenCardInfo}>
          <Text style={styles.tokenLabel}>{token.label}</Text>
          {token.entranceZone && (
            <Text style={styles.tokenZone}>{token.entranceZone}</Text>
          )}
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: isRevoked ? '#ef444422' : '#10b98122' },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: isRevoked ? '#ef4444' : '#10b981' },
            ]}
          >
            {isRevoked ? t('scannerTokens.revoked') : t('scannerTokens.active')}
          </Text>
        </View>
      </View>

      <View style={styles.tokenMeta}>
        <Text style={styles.tokenMetaText}>
          {t('scannerTokens.scans', { count: token.scanCount })}
        </Text>
        <Text style={styles.tokenMetaDot}>·</Text>
        <Text style={styles.tokenMetaText}>{lastUsedText}</Text>
      </View>

      {!isRevoked && (
        <Pressable
          style={[styles.revokeBtn, revoking && styles.btnDisabled]}
          onPress={() => onRevoke(token.id)}
          disabled={revoking}
          accessibilityRole="button"
          accessibilityLabel={t('scannerTokens.revoke')}
        >
          <Text style={styles.revokeBtnText}>
            {revoking ? t('scannerTokens.revoking') : t('scannerTokens.revoke')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Raw Token Modal (shown once after creation)
// ---------------------------------------------------------------------------

function RawTokenModal({
  visible,
  rawToken,
  onDismiss,
}: {
  visible: boolean;
  rawToken: string;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await Clipboard.setStringAsync(rawToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [rawToken]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      accessibilityViewIsModal
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{t('scannerTokens.tokenCreated')}</Text>
          <Text style={styles.modalHint}>{t('scannerTokens.tokenCreatedHint')}</Text>

          <View style={styles.rawTokenContainer}>
            <Text
              style={styles.rawTokenText}
              selectable
              accessibilityLabel={t('scannerTokens.rawToken')}
            >
              {rawToken}
            </Text>
          </View>

          <Pressable
            style={[styles.copyBtn, copied && styles.copyBtnCopied]}
            onPress={handleCopy}
            accessibilityRole="button"
            accessibilityLabel={t('scannerTokens.copyToken')}
          >
            <Text style={styles.copyBtnText}>
              {copied ? t('scannerTokens.copied') : t('scannerTokens.copyToken')}
            </Text>
          </Pressable>

          <Pressable
            style={styles.dismissBtn}
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={t('common.done')}
          >
            <Text style={styles.dismissBtnText}>{t('common.done')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Create Token Form
// ---------------------------------------------------------------------------

function CreateTokenForm({
  onSubmit,
  creating,
  onCancel,
}: {
  onSubmit: (data: CreateTokenForm) => void;
  creating: boolean;
  onCancel: () => void;
}) {
  const { t } = useTranslation();

  const schema = z.object({
    label: z.string().min(1, t('scannerTokens.labelRequired')),
    entranceZone: z.string().optional(),
    validFrom: z.string().min(1, t('scannerTokens.validFromRequired')),
    validUntil: z.string().min(1, t('scannerTokens.validUntilRequired')),
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateTokenForm>({
    resolver: zodResolver(schema),
    defaultValues: { label: '', entranceZone: '', validFrom: '', validUntil: '' },
  });

  return (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>{t('scannerTokens.createToken')}</Text>

      <Controller
        control={control}
        name="label"
        render={({ field: { onChange, onBlur, value } }) => (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('scannerTokens.label')}</Text>
            <TextInput
              style={[styles.input, errors.label && styles.inputError]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder={t('scannerTokens.labelPlaceholder')}
              accessibilityLabel={t('scannerTokens.label')}
            />
            {errors.label && (
              <Text style={styles.error} accessibilityRole="alert">
                {errors.label.message}
              </Text>
            )}
          </View>
        )}
      />

      <Controller
        control={control}
        name="entranceZone"
        render={({ field: { onChange, onBlur, value } }) => (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('scannerTokens.entranceZone')}</Text>
            <TextInput
              style={styles.input}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder={t('scannerTokens.zonePlaceholder')}
              accessibilityLabel={t('scannerTokens.entranceZone')}
            />
          </View>
        )}
      />

      <Controller
        control={control}
        name="validFrom"
        render={({ field: { onChange, onBlur, value } }) => (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('scannerTokens.validFrom')}</Text>
            <TextInput
              style={[styles.input, errors.validFrom && styles.inputError]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder={t('scannerTokens.dateFormat')}
              accessibilityLabel={t('scannerTokens.validFrom')}
            />
            {errors.validFrom && (
              <Text style={styles.error} accessibilityRole="alert">
                {errors.validFrom.message}
              </Text>
            )}
          </View>
        )}
      />

      <Controller
        control={control}
        name="validUntil"
        render={({ field: { onChange, onBlur, value } }) => (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('scannerTokens.validUntil')}</Text>
            <TextInput
              style={[styles.input, errors.validUntil && styles.inputError]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder={t('scannerTokens.dateFormat')}
              accessibilityLabel={t('scannerTokens.validUntil')}
            />
            {errors.validUntil && (
              <Text style={styles.error} accessibilityRole="alert">
                {errors.validUntil.message}
              </Text>
            )}
          </View>
        )}
      />

      <View style={styles.formActions}>
        <Pressable
          style={styles.cancelBtn}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={t('common.cancel')}
        >
          <Text style={styles.cancelBtnText}>{t('common.cancel')}</Text>
        </Pressable>

        <Pressable
          style={[styles.createBtn, creating && styles.btnDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={creating}
          accessibilityRole="button"
          accessibilityLabel={t('scannerTokens.create')}
        >
          <Text style={styles.createBtnText}>
            {creating ? t('scannerTokens.creating') : t('scannerTokens.create')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

interface ScannerTokensData {
  scannerTokens: ScannerToken[];
}

interface CreateScannerTokenData {
  createScannerToken: { rawToken: string };
}

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function ScannerTokensScreen() {
  const { t } = useTranslation();
  const { id: eventId } = useLocalSearchParams<{ id: string }>();

  const [showForm, setShowForm] = useState(false);
  const [rawToken, setRawToken] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery<ScannerTokensData>(SCANNER_TOKENS_QUERY, {
    variables: { eventId },
    skip: !eventId,
  });

  const [createToken, { loading: creating }] = useMutation<CreateScannerTokenData>(
    CREATE_SCANNER_TOKEN_MUTATION,
  );
  const [revokeToken] = useMutation(REVOKE_SCANNER_TOKEN_MUTATION);

  const tokens: ScannerToken[] = data?.scannerTokens ?? [];

  const handleCreate = useCallback(
    async (formData: CreateTokenForm) => {
      try {
        const result = await createToken({
          variables: {
            eventId,
            input: {
              label: formData.label,
              entranceZone: formData.entranceZone || null,
              validFrom: formData.validFrom,
              validUntil: formData.validUntil,
            },
          },
        });
        const createdRawToken = result.data?.createScannerToken?.rawToken;
        if (createdRawToken) {
          setRawToken(createdRawToken);
        }
        setShowForm(false);
        await refetch();
      } catch {
        Alert.alert(t('common.error'), t('scannerTokens.createError'));
      }
    },
    [eventId, createToken, refetch, t],
  );

  const handleRevoke = useCallback(
    (tokenId: string) => {
      Alert.alert(t('scannerTokens.revokeTitle'), t('scannerTokens.revokeConfirm'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('scannerTokens.revoke'),
          style: 'destructive',
          onPress: async () => {
            setRevokingId(tokenId);
            try {
              await revokeToken({ variables: { id: tokenId } });
              await refetch();
            } catch {
              Alert.alert(t('common.error'), t('scannerTokens.revokeError'));
            } finally {
              setRevokingId(null);
            }
          },
        },
      ]);
    },
    [revokeToken, refetch, t],
  );

  const renderToken = useCallback(
    ({ item }: { item: ScannerToken }) => (
      <TokenCard
        token={item}
        onRevoke={handleRevoke}
        revoking={revokingId === item.id}
      />
    ),
    [handleRevoke, revokingId],
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <Text style={styles.backBtnText}>← {t('common.back')}</Text>
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header">
          {t('scannerTokens.title')}
        </Text>
      </View>

      {/* Create form or button */}
      {showForm ? (
        <ScrollView style={styles.formScroll}>
          <CreateTokenForm
            onSubmit={handleCreate}
            creating={creating}
            onCancel={() => setShowForm(false)}
          />
        </ScrollView>
      ) : (
        <>
          <Pressable
            style={styles.newTokenBtn}
            onPress={() => setShowForm(true)}
            accessibilityRole="button"
            accessibilityLabel={t('scannerTokens.createToken')}
          >
            <Text style={styles.newTokenBtnText}>+ {t('scannerTokens.createToken')}</Text>
          </Pressable>

          {tokens.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔑</Text>
              <Text style={styles.emptyTitle}>{t('scannerTokens.noTokens')}</Text>
              <Text style={styles.emptyHint}>{t('scannerTokens.noTokensHint')}</Text>
            </View>
          ) : (
            <FlatList
              data={tokens}
              keyExtractor={(item) => item.id}
              renderItem={renderToken}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </>
      )}

      {/* Raw token modal — shown once after creation */}
      <RawTokenModal
        visible={!!rawToken}
        rawToken={rawToken ?? ''}
        onDismiss={() => setRawToken(null)}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  backBtn: { marginBottom: 8 },
  backBtnText: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  heading: { fontSize: 24, fontWeight: '800', color: '#111827' },

  // New token button
  newTokenBtn: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  newTokenBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Token list
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },

  // Token card
  tokenCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  tokenCardRevoked: { opacity: 0.6 },
  tokenCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tokenCardInfo: { flex: 1 },
  tokenLabel: { fontSize: 16, fontWeight: '700', color: '#111827' },
  tokenZone: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  tokenMeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  tokenMetaText: { fontSize: 12, color: '#6b7280' },
  tokenMetaDot: { marginHorizontal: 6, color: '#d1d5db' },

  // Revoke button
  revokeBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#ef444415',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  revokeBtnText: { color: '#ef4444', fontWeight: '600', fontSize: 13 },

  // Empty state
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 6 },
  emptyHint: { fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 20 },

  // Form
  formScroll: { flex: 1 },
  formContainer: { padding: 20 },
  formTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
  fieldGroup: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#fff',
  },
  inputError: { borderColor: '#ef4444' },
  error: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  formActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  cancelBtnText: { color: '#6b7280', fontWeight: '700', fontSize: 15 },
  createBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#6366f1',
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnDisabled: { opacity: 0.6 },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
  modalHint: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  rawTokenContainer: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 16,
    width: '100%',
    alignItems: 'center',
  },
  rawTokenText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 2,
  },
  copyBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  copyBtnCopied: { backgroundColor: '#10b981' },
  copyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  dismissBtn: {
    paddingVertical: 10,
    width: '100%',
    alignItems: 'center',
  },
  dismissBtnText: { color: '#6b7280', fontWeight: '600', fontSize: 15 },
});
