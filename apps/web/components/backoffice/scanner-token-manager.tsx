'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2, Plus, X, Copy, ShieldOff } from 'lucide-react';
import {
  SCANNER_TOKENS_QUERY,
  CREATE_SCANNER_TOKEN_MUTATION,
  REVOKE_SCANNER_TOKEN_MUTATION,
} from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { createScannerTokenSchema, type CreateScannerTokenInput } from '@/lib/backoffice/validation/schemas';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { ConfirmDialog } from './confirm-dialog';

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

interface ScannerTokensData {
  scannerTokens: ScannerToken[];
}

interface ScannerTokenManagerProps {
  readonly eventId: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getTokenStatus(token: ScannerToken): 'active' | 'revoked' | 'expired' {
  if (token.revokedAt) return 'revoked';
  if (new Date(token.validUntil) < new Date()) return 'expired';
  return 'active';
}

const TOKEN_STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-500/20 text-green-600 border-green-500/30',
  revoked: 'bg-red-500/20 text-red-600 border-red-500/30',
  expired: 'bg-muted text-foreground-secondary border-border',
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ScannerTokenManager({ eventId }: ScannerTokenManagerProps) {
  const t = useTranslations('scannerTokens');
  const addToast = useToastStore((s) => s.addToast);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ScannerToken | null>(null);
  const [newRawToken, setNewRawToken] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery<ScannerTokensData>(SCANNER_TOKENS_QUERY, {
    variables: { eventId },
    skip: !eventId,
  });

  const tokens = data?.scannerTokens ?? [];

  // Count active tokens (not revoked AND validUntil in the future)
  const activeCount = useMemo(() => {
    const now = new Date();
    return tokens.filter(
      (token) => !token.revokedAt && new Date(token.validUntil) > now,
    ).length;
  }, [tokens]);

  const form = useForm<CreateScannerTokenInput>({
    resolver: zodResolver(createScannerTokenSchema),
    defaultValues: {
      label: '',
      validFrom: '',
      validUntil: '',
    },
  });

  const [createToken, { loading: createLoading }] = useMutation<{
    createScannerToken: { scannerToken: ScannerToken; rawToken: string };
  }>(CREATE_SCANNER_TOKEN_MUTATION, {
    onCompleted: (result) => {
      const rawToken = result?.createScannerToken?.rawToken;
      if (rawToken) {
        setNewRawToken(rawToken);
      }
      addToast({ type: 'success', message: t('createSuccess'), duration: 5000 });
      form.reset();
      setShowCreateForm(false);
      void refetch();
    },
    onError: (err) => {
      addToast({ type: 'error', message: err.message });
    },
  });

  const [revokeToken, { loading: revokeLoading }] = useMutation(
    REVOKE_SCANNER_TOKEN_MUTATION,
    {
      onCompleted: () => {
        addToast({ type: 'success', message: t('revokeSuccess'), duration: 5000 });
        setRevokeTarget(null);
        void refetch();
      },
      onError: (err) => {
        addToast({ type: 'error', message: err.message });
        setRevokeTarget(null);
      },
    },
  );

  const onSubmit = (values: CreateScannerTokenInput) => {
    void createToken({
      variables: {
        eventId,
        input: {
          label: values.label,
          validFrom: values.validFrom,
          validUntil: values.validUntil,
        },
      },
    });
  };

  const handleRevokeConfirm = () => {
    if (!revokeTarget) return;
    void revokeToken({ variables: { id: revokeTarget.id } });
  };

  const handleCopyToken = async () => {
    if (!newRawToken) return;
    try {
      await navigator.clipboard.writeText(newRawToken);
      addToast({ type: 'info', message: t('tokenCopied'), duration: 3000 });
    } catch {
      // Fallback: select text for manual copy
      addToast({ type: 'error', message: 'Failed to copy to clipboard' });
    }
  };

  return (
    <section aria-labelledby="scanner-tokens-heading" className="rounded-lg border border-border">
      {/* Header */}
      <div className="px-4 py-3 bg-background-surface rounded-t-lg flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 id="scanner-tokens-heading" className="text-sm font-semibold text-foreground">
            {t('title')}
          </h2>
          <span className="text-xs text-foreground-secondary">
            {t('activeTokens', { count: activeCount })}
          </span>
        </div>
        {!showCreateForm && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCreateForm(true)}
            aria-label={t('createToken')}
          >
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            {t('createToken')}
          </Button>
        )}
      </div>

      {/* New token display (copy-to-clipboard) */}
      {newRawToken && (
        <div className="px-4 py-3 border-b border-border bg-green-500/5">
          <div className="flex items-center gap-2">
            <p className="text-xs text-foreground-secondary flex-1">
              New token created. Copy it now — it won&apos;t be shown again:
            </p>
            <button
              type="button"
              onClick={() => setNewRawToken(null)}
              className="text-foreground-secondary hover:text-foreground"
              aria-label="Dismiss token"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 text-xs bg-background-surface border border-border rounded px-3 py-2 font-mono break-all">
              {newRawToken}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyToken}
              aria-label={t('copyToken')}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* Create form */}
      {showCreateForm && (
        <div className="px-4 py-4 border-b border-border bg-background-surface/50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">
              {t('createToken')}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                form.reset();
              }}
              className="text-foreground-secondary hover:text-foreground"
              aria-label={t('closeCreateForm')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              <div>
                <label
                  htmlFor="st-label"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {t('form.labelField')}
                </label>
                <Input
                  id="st-label"
                  placeholder={t('form.labelPlaceholder')}
                  disabled={createLoading}
                  {...form.register('label')}
                />
                {form.formState.errors.label && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.label.message}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="st-valid-from"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.validFromLabel')}
                  </label>
                  <Input
                    id="st-valid-from"
                    type="datetime-local"
                    disabled={createLoading}
                    {...form.register('validFrom')}
                  />
                  {form.formState.errors.validFrom && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.validFrom.message}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="st-valid-until"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.validUntilLabel')}
                  </label>
                  <Input
                    id="st-valid-until"
                    type="datetime-local"
                    disabled={createLoading}
                    {...form.register('validUntil')}
                  />
                  {form.formState.errors.validUntil && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.validUntil.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={createLoading}>
                  {createLoading && (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" aria-hidden="true" />
                  )}
                  {t('createToken')}
                </Button>
              </div>
            </form>
          </FormProvider>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="px-4 py-6 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-foreground-secondary" aria-hidden="true" />
          <span className="ml-2 text-sm text-foreground-secondary">{t('loadingTokens')}</span>
        </div>
      )}

      {/* Empty state */}
      {!loading && tokens.length === 0 && (
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          {t('noTokens')}
        </p>
      )}

      {/* Tokens list */}
      {!loading && tokens.length > 0 && (
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.label')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.entranceZone')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.validFrom')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.validUntil')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.status')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.scanCount')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.lastUsed')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tokens.map((token) => {
              const status = getTokenStatus(token);
              return (
                <tr key={token.id} className="hover:bg-background-surface/50">
                  <td className="px-4 py-3 font-medium text-foreground">{token.label}</td>
                  <td className="px-4 py-3 text-foreground-secondary">
                    {token.entranceZone ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-foreground-secondary">
                    {new Date(token.validFrom).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-foreground-secondary">
                    {new Date(token.validUntil).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
                        TOKEN_STATUS_BADGE[status],
                      ].join(' ')}
                    >
                      {t(`status.${status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-foreground-secondary">{token.scanCount}</td>
                  <td className="px-4 py-3 text-foreground-secondary">
                    {token.lastUsedAt
                      ? new Date(token.lastUsedAt).toLocaleString()
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {status === 'active' && (
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(token)}
                        className="text-destructive hover:text-destructive/80 text-xs inline-flex items-center gap-1"
                        aria-label={`Revoke ${token.label}`}
                      >
                        <ShieldOff className="h-3 w-3" aria-hidden="true" />
                        {t('revokeToken')}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Revoke confirmation dialog */}
      <ConfirmDialog
        open={!!revokeTarget}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title={t('revokeConfirmTitle')}
        description={t('revokeConfirmDescription')}
        confirmLabel={t('revokeToken')}
        variant="destructive"
        onConfirm={handleRevokeConfirm}
        loading={revokeLoading}
      />
    </section>
  );
}
