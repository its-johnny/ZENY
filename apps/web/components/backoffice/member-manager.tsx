'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2, UserPlus, Trash2 } from 'lucide-react';
import { INVITE_MANAGER_MUTATION, REMOVE_MANAGER_MUTATION } from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { inviteManagerSchema, type InviteManagerInput } from '@/lib/backoffice/validation/schemas';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { useAuthStore } from '@/lib/auth/token-store';
import { ConfirmDialog } from './confirm-dialog';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Manager {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: string;
  createdAt?: string;
}

interface MemberManagerProps {
  readonly companyId: string;
  readonly companyName: string;
  readonly managers: Manager[];
  readonly onRefresh: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MemberManager({
  companyId,
  companyName,
  managers,
  onRefresh,
}: MemberManagerProps) {
  const t = useTranslations('companies.detail');
  const tCommon = useTranslations('common');
  const addToast = useToastStore((s) => s.addToast);
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';

  // Invite form state
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Remove confirmation state
  const [removeTarget, setRemoveTarget] = useState<Manager | null>(null);

  const form = useForm<InviteManagerInput>({
    resolver: zodResolver(inviteManagerSchema),
    defaultValues: { email: '', role: 'MANAGER' },
  });

  const [inviteManager, { loading: inviteLoading }] = useMutation(
    INVITE_MANAGER_MUTATION,
    {
      onCompleted: () => {
        const email = form.getValues('email');
        addToast({
          type: 'success',
          message: t('inviteSuccess', { email }),
          duration: 5000,
        });
        form.reset();
        setShowInviteForm(false);
        setInviteError(null);
        onRefresh();
      },
      onError: (err) => {
        setInviteError(err.message);
      },
    },
  );

  const [removeManager, { loading: removeLoading }] = useMutation(
    REMOVE_MANAGER_MUTATION,
    {
      onCompleted: () => {
        addToast({
          type: 'success',
          message: t('removeSuccess'),
          duration: 5000,
        });
        setRemoveTarget(null);
        onRefresh();
      },
      onError: (err) => {
        addToast({ type: 'error', message: err.message });
        setRemoveTarget(null);
      },
    },
  );

  const onInviteSubmit = (data: InviteManagerInput) => {
    setInviteError(null);
    void inviteManager({
      variables: { input: { companyId, email: data.email, role: data.role } },
    });
  };

  const handleRemoveConfirm = () => {
    if (!removeTarget) return;
    void removeManager({
      variables: { companyId, userId: removeTarget.id },
    });
  };

  // Sort by join date descending (most recent first)
  const sortedManagers = [...managers].sort((a, b) => {
    if (!a.createdAt || !b.createdAt) return 0;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <section aria-labelledby="managers-heading" className="rounded-lg border border-border">
      {/* Header */}
      <div className="px-4 py-3 bg-background-surface rounded-t-lg flex items-center justify-between">
        <h2 id="managers-heading" className="text-sm font-semibold text-foreground">
          {t('managersCount', { count: managers.length })}
        </h2>
        {isSuperAdmin && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowInviteForm(!showInviteForm)}
            aria-label={t('inviteManager')}
          >
            <UserPlus className="h-4 w-4 mr-1" aria-hidden="true" />
            {t('inviteManager')}
          </Button>
        )}
      </div>

      {/* Invite form */}
      {showInviteForm && isSuperAdmin && (
        <div className="px-4 py-4 border-b border-border bg-background-surface/50">
          <FormProvider {...form}>
            <form
              onSubmit={form.handleSubmit(onInviteSubmit)}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label
                  htmlFor="invite-email"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {t('inviteEmailLabel')}
                </label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder={t('inviteEmailPlaceholder')}
                  disabled={inviteLoading}
                  {...form.register('email')}
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>
              <div className="w-40">
                <label
                  htmlFor="invite-role"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {t('inviteRoleLabel')}
                </label>
                <select
                  id="invite-role"
                  disabled={inviteLoading}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  {...form.register('role')}
                >
                  <option value="MANAGER">MANAGER</option>
                  <option value="COMPANY_ADMIN">COMPANY_ADMIN</option>
                </select>
              </div>
              <Button type="submit" size="sm" disabled={inviteLoading}>
                {inviteLoading && (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" aria-hidden="true" />
                )}
                {t('inviteSubmit')}
              </Button>
            </form>
          </FormProvider>
          {inviteError && (
            <p role="alert" className="text-xs text-destructive mt-2">
              {inviteError}
            </p>
          )}
        </div>
      )}

      {/* Members list */}
      {sortedManagers.length === 0 ? (
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          {t('noManagers')}
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {tCommon('user')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {tCommon('role')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('joined')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {tCommon('actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedManagers.map((manager) => (
              <tr key={manager.id} className="hover:bg-background-surface/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {manager.avatarUrl ? (
                      <Image
                        src={manager.avatarUrl}
                        alt={manager.username}
                        width={28}
                        height={28}
                        className="h-7 w-7 rounded-full object-cover border border-border"
                        unoptimized
                      />
                    ) : (
                      <div className="h-7 w-7 rounded-full bg-background-surface border border-border flex items-center justify-center text-xs font-bold text-foreground-secondary">
                        {manager.username[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-foreground">{manager.username}</p>
                      <p className="text-xs text-foreground-secondary">{manager.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border bg-muted text-foreground-secondary border-border">
                    {manager.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {manager.createdAt
                    ? new Date(manager.createdAt).toLocaleDateString()
                    : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/backoffice/users/${manager.id}`}
                      className="text-primary hover:underline text-xs"
                    >
                      {t('viewUser')}
                    </Link>
                    {isSuperAdmin && manager.id !== currentUser?.id && (
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(manager)}
                        className="text-destructive hover:text-destructive/80 text-xs inline-flex items-center gap-1"
                        aria-label={`Remove ${manager.username}`}
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        {t('removeManager')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Remove confirmation dialog */}
      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title={t('removeManagerTitle')}
        description={t('removeManagerDescription', {
          username: removeTarget?.username ?? '',
          company: companyName,
        })}
        confirmLabel={t('removeManager')}
        variant="destructive"
        onConfirm={handleRemoveConfirm}
        loading={removeLoading}
      />
    </section>
  );
}
