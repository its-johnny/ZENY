'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ADMIN_USERS_QUERY, UPDATE_GLOBAL_ROLE_MUTATION } from '@zeny/api-client';
import { BulkActionsToolbar } from '@/components/admin/bulk-actions';
import { objectsToCsv, downloadCsv } from '@/lib/csv-export';

interface User {
  id: string;
  email: string;
  username: string;
  globalRole: string;
  verified: boolean;
  createdAt: string;
}

interface UsersData {
  users: {
    edges: { node: User; cursor: string }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

const ROLE_BADGE: Record<string, string> = {
  SUPERADMIN: 'bg-primary/20 text-primary border-primary/30',
  SUPPORT: 'bg-accent/20 text-accent border-accent/30',
  USER: 'bg-muted text-foreground-secondary border-border',
};

const GLOBAL_ROLES = ['SUPERADMIN', 'SUPPORT', 'USER'] as const;

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [after, setAfter] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const t = useTranslations('users');
  const tc = useTranslations('common');

  const { data, loading, error, refetch } = useQuery<UsersData>(ADMIN_USERS_QUERY, {
    variables: { search: search || undefined, first: 20, after },
  });

  const userEdges = data?.users?.edges;
  const pageInfo = data?.users?.pageInfo;

  const users = useMemo(
    () => {
      const allUsers = userEdges?.map((edge: { node: User; cursor: string }) => edge.node) ?? [];
      return roleFilter ? allUsers.filter((user: User) => user.globalRole === roleFilter) : allUsers;
    },
    [userEdges, roleFilter],
  );

  const allSelected = users.length > 0 && users.every((u: User) => selectedIds.has(u.id));

  const toggleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(users.map((u: User) => u.id)));
    }
  }, [allSelected, users]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleExportCsv = useCallback(() => {
    const selectedUsers = users.filter((u: User) => selectedIds.has(u.id));
    const csv = objectsToCsv(selectedUsers, [
      { key: 'username', header: 'Username' },
      { key: 'email', header: 'Email' },
      { key: 'globalRole', header: 'Role' },
      { key: 'verified', header: 'Verified' },
      { key: 'createdAt', header: 'Joined' },
    ]);
    downloadCsv(csv, `users-export-${new Date().toISOString().slice(0, 10)}.csv`);
  }, [users, selectedIds]);

  const [updateRole] = useMutation(UPDATE_GLOBAL_ROLE_MUTATION);

  const handleAssignRole = useCallback(async (role: string) => {
    const ids = [...selectedIds];

    await Promise.allSettled(
      ids.map((userId) => updateRole({ variables: { userId, role } }))
    );

    setSelectedIds(new Set());
    refetch();
  }, [selectedIds, updateRole, refetch]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          placeholder={t('searchPlaceholder')}
          value={search}
          aria-label={t('searchLabel')}
          onChange={(e) => { setSearch(e.target.value); setAfter(null); }}
          className="flex-1 min-w-[200px] max-w-sm rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <select
          value={roleFilter}
          aria-label={t('filterByRole')}
          onChange={(e) => { setRoleFilter(e.target.value); setAfter(null); }}
          className="rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">{t('allRoles')}</option>
          {GLOBAL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Actions Toolbar */}
      <BulkActionsToolbar
        selectedCount={selectedIds.size}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportCsv={handleExportCsv}
        onAssignRole={handleAssignRole}
        availableRoles={[...GLOBAL_ROLES]}
        showRoleAction
      />

      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
          <p className="text-destructive text-sm">{error.message}</p>
        </div>
      )}

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  aria-label={t('selectAll')}
                  className="rounded border-border"
                />
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.user')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.role')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.verified')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.joined')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-foreground-secondary">
                  {tc('loading')}
                </td>
              </tr>
            )}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-foreground-secondary">
                  {t('noUsersFound')}
                </td>
              </tr>
            )}
            {users.map((user: User) => (
              <tr key={user.id} className="hover:bg-background-surface/50 transition-colors">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(user.id)}
                    onChange={() => toggleSelect(user.id)}
                    aria-label={`${t('selectUser')} ${user.username}`}
                    className="rounded border-border"
                  />
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-foreground">{user.username}</p>
                    <p className="text-foreground-secondary text-xs">{user.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
                      ROLE_BADGE[user.globalRole] ?? ROLE_BADGE['USER'],
                    ].join(' ')}
                  >
                    {user.globalRole}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={user.verified ? 'text-green-400' : 'text-foreground-secondary'}>
                    {user.verified ? tc('yes') : tc('no')}
                  </span>
                </td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/users/${user.id}`}
                    className="text-primary hover:underline text-xs"
                  >
                    {tc('view')}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pageInfo?.hasNextPage && (
        <div className="flex justify-center">
          <button
            onClick={() => setAfter(pageInfo.endCursor)}
            className="px-4 py-2 text-sm bg-background-surface border border-border rounded-md text-foreground hover:bg-background-card transition-colors"
          >
            {tc('loadMore')}
          </button>
        </div>
      )}
    </div>
  );
}
