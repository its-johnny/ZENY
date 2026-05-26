'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import {
  ADMIN_USER_QUERY,
  UPDATE_GLOBAL_ROLE_MUTATION,
  USER_AUDIT_LOGS_QUERY,
} from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { DetailView } from '@/components/backoffice/detail-view';
import { PageSkeleton } from '@/components/backoffice/page-skeleton';
import { ErrorDisplay } from '@/components/backoffice/error-display';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
}

interface CompanyRole {
  role: string;
  createdAt: string;
  company: { id: string; name: string };
}

interface UserDetail {
  id: string;
  email: string;
  username: string;
  phone: string | null;
  phoneVerified: boolean;
  avatarUrl: string | null;
  globalRole: string;
  language: string;
  theme: string;
  verified: boolean;
  notificationPreferences: NotificationPreferences | null;
  companyRoles: CompanyRole[];
  createdAt: string;
  updatedAt: string;
}

interface UserDetailData {
  user: UserDetail | null;
}

interface AuditLogEntry {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

interface AuditLogsData {
  auditLogs: {
    entries: AuditLogEntry[];
    total: number;
  };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GLOBAL_ROLES = ['USER', 'SUPPORT', 'SUPERADMIN'] as const;

const ROLE_BADGE: Record<string, string> = {
  SUPERADMIN: 'bg-primary/20 text-primary border-primary/30',
  SUPPORT: 'bg-accent/20 text-accent border-accent/30',
  USER: 'bg-muted text-foreground-secondary border-border',
  MANAGER: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
};

const AUDIT_LOG_LIMIT = 10;

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations('users.detail');
  const tUsers = useTranslations('users');
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';
  const isSelf = currentUser?.id === id;
  const addToast = useToastStore((s) => s.addToast);

  // Track the previous role for revert on error
  const [previousRole, setPreviousRole] = useState<string | null>(null);

  const { data, loading, error, refetch } = useQuery<UserDetailData>(ADMIN_USER_QUERY, {
    variables: { id },
    skip: !id,
  });

  const { data: auditData, loading: auditLoading } = useQuery<AuditLogsData>(
    USER_AUDIT_LOGS_QUERY,
    {
      variables: { userId: id, limit: AUDIT_LOG_LIMIT },
      skip: !id,
    },
  );

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);
  const tc = useTranslations('common');

  const [updateGlobalRole, { loading: roleLoading }] = useMutation(
    UPDATE_GLOBAL_ROLE_MUTATION,
    {
      onCompleted: (result) => {
        const updatedRole = (result as { updateGlobalRole: { globalRole: string } })
          .updateGlobalRole.globalRole;
        setPreviousRole(null);
        addToast({
          type: 'success',
          message: t('roleChangeSuccess', { role: updatedRole }),
        });
      },
      onError: (err) => {
        // Revert the select to the previous value
        if (previousRole) {
          // Force refetch to revert UI state
          refetch();
        }
        addToast({ type: 'error', message: err.message });
        setPreviousRole(null);
      },
    },
  );

  const handleRoleChange = useCallback(
    (newRole: string) => {
      if (!data?.user) return;
      setPreviousRole(data.user.globalRole);
      void updateGlobalRole({ variables: { userId: id, role: newRole } });
    },
    [data?.user, id, updateGlobalRole],
  );

  // Loading state
  if (loading && !timedOut) {
    return <PageSkeleton />;
  }

  // Timeout state
  if (timedOut) {
    return (
      <ErrorDisplay
        error={{ message: tc('timeoutError') }}
        onRetry={() => refetch()}
      />
    );
  }

  // Error state
  if (error) {
    return <ErrorDisplay error={error} onRetry={() => refetch()} isNetworkError={'networkError' in error && !!error.networkError} />;
  }

  const user = data?.user;

  if (!user) {
    return (
      <div className="space-y-4">
        <Link
          href="/backoffice/users"
          className="inline-flex items-center gap-1 text-sm text-foreground-secondary hover:text-foreground transition-colors"
        >
          ← {t('backToUsers')}
        </Link>
        <p className="text-foreground-secondary">{t('notFound')}</p>
      </div>
    );
  }

  const auditLogs = auditData?.auditLogs?.entries ?? [];

  return (
    <DetailView
      title={user.username}
      subtitle={user.email}
      breadcrumbs={[
        { label: tUsers('title'), href: '/backoffice/users' },
        { label: user.username },
      ]}
      actions={
        <span
          className={[
            'inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border',
            ROLE_BADGE[user.globalRole] ?? ROLE_BADGE['USER'],
          ].join(' ')}
          aria-label={`${t('globalRole')}: ${user.globalRole}`}
        >
          {user.globalRole}
        </span>
      }
    >
      <div className="space-y-6 max-w-3xl">
        {/* Profile details */}
        <section
          aria-labelledby="profile-heading"
          className="rounded-lg border border-border divide-y divide-border"
        >
          <SectionHeader id="profile-heading">{t('profile')}</SectionHeader>

          {/* Avatar */}
          {user.avatarUrl && (
            <div className="flex items-center px-4 py-3 gap-4">
              <span className="w-36 flex-shrink-0 text-sm text-foreground-secondary">
                Avatar
              </span>
              <img
                src={user.avatarUrl}
                alt={`${user.username} avatar`}
                className="h-10 w-10 rounded-full object-cover"
              />
            </div>
          )}

          <DetailRow label="Email" value={user.email} />
          <DetailRow label="Username" value={user.username} />
          <DetailRow label={t('phone')} value={user.phone ?? '—'} />
          <DetailRow label={t('phoneVerified')} value={user.phoneVerified ? 'Yes' : 'No'} />
          <DetailRow label={t('emailVerified')} value={user.verified ? 'Yes' : 'No'} />
          <DetailRow label={t('language')} value={user.language ?? '—'} />
          <DetailRow label={t('theme')} value={user.theme ?? '—'} />
          <DetailRow label={t('joined')} value={new Date(user.createdAt).toLocaleString()} />
          <DetailRow
            label={t('lastUpdated')}
            value={new Date(user.updatedAt).toLocaleString()}
          />
        </section>

        {/* Notification Preferences */}
        <section
          aria-labelledby="notifications-heading"
          className="rounded-lg border border-border divide-y divide-border"
        >
          <SectionHeader id="notifications-heading">
            {t('notificationPreferences')}
          </SectionHeader>
          {user.notificationPreferences ? (
            <>
              <DetailRow
                label="Email"
                value={user.notificationPreferences.email ? 'Enabled' : 'Disabled'}
              />
              <DetailRow
                label="Push"
                value={user.notificationPreferences.push ? 'Enabled' : 'Disabled'}
              />
              <DetailRow
                label="SMS"
                value={user.notificationPreferences.sms ? 'Enabled' : 'Disabled'}
              />
            </>
          ) : (
            <p className="px-4 py-4 text-sm text-foreground-secondary">
              No notification preferences configured.
            </p>
          )}
        </section>

        {/* Role assignment */}
        <RoleSection
          user={user}
          isSuperAdmin={isSuperAdmin}
          isSelf={isSelf}
          roleLoading={roleLoading}
          onRoleChange={handleRoleChange}
          t={t}
        />

        {/* Company roles */}
        <section
          aria-labelledby="company-roles-heading"
          className="rounded-lg border border-border"
        >
          <SectionHeader id="company-roles-heading">{t('companyRoles')}</SectionHeader>
          {user.companyRoles.length === 0 ? (
            <p className="px-4 py-4 text-sm text-foreground-secondary">
              {t('noCompanyRoles')}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-background-surface">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('company')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('role')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('since')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {user.companyRoles.map((cr: CompanyRole) => (
                  <tr key={cr.company.id} className="hover:bg-background-surface/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/backoffice/companies/${cr.company.id}`}
                        className="text-primary hover:underline"
                      >
                        {cr.company.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-foreground-secondary">{cr.role}</td>
                    <td className="px-4 py-3 text-foreground-secondary">
                      {new Date(cr.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Recent Audit Logs */}
        <AuditLogsSection
          auditLogs={auditLogs}
          auditLoading={auditLoading}
          t={t}
        />
      </div>
    </DetailView>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

interface RoleSectionProps {
  user: UserDetail;
  isSuperAdmin: boolean;
  isSelf: boolean;
  roleLoading: boolean;
  onRoleChange: (role: string) => void;
  t: (key: string, values?: Record<string, string>) => string;
}

function RoleSection({
  user,
  isSuperAdmin,
  isSelf,
  roleLoading,
  onRoleChange,
  t,
}: Readonly<RoleSectionProps>) {
  if (!isSuperAdmin) {
    return (
      <section aria-labelledby="role-heading" className="rounded-lg border border-border">
        <SectionHeader id="role-heading">{t('globalRole')}</SectionHeader>
        <div className="p-4 space-y-3">
          <p className="text-sm text-foreground-secondary">
            {t('supportReadOnly', { role: user.globalRole })}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="role-heading" className="rounded-lg border border-border">
      <SectionHeader id="role-heading">{t('globalRole')}</SectionHeader>
      <div className="p-4 space-y-3">
        {isSelf ? (
          <div className="space-y-2">
            <p className="text-sm text-foreground-secondary">
              {t('selfRoleDisabled')}
            </p>
            <select
              aria-label={t('changeRole')}
              value={user.globalRole}
              disabled
              className="rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground opacity-50 cursor-not-allowed"
            >
              {GLOBAL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <p className="text-sm text-foreground-secondary">
              {t('roleChangeAuditNote')}
            </p>
            <div className="flex items-center gap-3">
              <select
                aria-label={t('changeRole')}
                defaultValue={user.globalRole}
                disabled={roleLoading}
                onChange={(e) => onRoleChange(e.target.value)}
                className="rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                {GLOBAL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {roleLoading && (
                <span className="text-xs text-foreground-secondary">
                  {t('saving')}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

interface AuditLogsSectionProps {
  auditLogs: AuditLogEntry[];
  auditLoading: boolean;
  t: (key: string) => string;
}

function AuditLogsSection({
  auditLogs,
  auditLoading,
  t,
}: Readonly<AuditLogsSectionProps>) {
  if (auditLoading) {
    return (
      <section aria-labelledby="audit-logs-heading" className="rounded-lg border border-border">
        <SectionHeader id="audit-logs-heading">{t('recentAuditLogs')}</SectionHeader>
        <div className="px-4 py-4">
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-full" />
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-5/6" />
          </div>
        </div>
      </section>
    );
  }

  if (auditLogs.length === 0) {
    return (
      <section aria-labelledby="audit-logs-heading" className="rounded-lg border border-border">
        <SectionHeader id="audit-logs-heading">{t('recentAuditLogs')}</SectionHeader>
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          {t('noAuditLogs')}
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="audit-logs-heading" className="rounded-lg border border-border">
      <SectionHeader id="audit-logs-heading">{t('recentAuditLogs')}</SectionHeader>
      <table className="w-full text-sm">
        <thead className="bg-background-surface">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
              Action
            </th>
            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
              Resource
            </th>
            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
              Date
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {auditLogs.map((log) => (
            <tr key={log.id} className="hover:bg-background-surface/50">
              <td className="px-4 py-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground-secondary border border-border">
                  {log.action}
                </span>
              </td>
              <td className="px-4 py-3 text-foreground-secondary">
                {log.resourceType}
                {log.resourceId && (
                  <span className="text-foreground-secondary/60 ml-1">
                    #{log.resourceId.slice(0, 8)}
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-foreground-secondary">
                {new Date(log.createdAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function SectionHeader({ id, children }: Readonly<{ id: string; children: React.ReactNode }>) {
  return (
    <div className="px-4 py-3 bg-background-surface rounded-t-lg">
      <h2 id={id} className="text-sm font-semibold text-foreground">
        {children}
      </h2>
    </div>
  );
}

function DetailRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="flex items-center px-4 py-3 gap-4">
      <span className="w-36 flex-shrink-0 text-sm text-foreground-secondary">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}
