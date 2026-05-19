'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ADMIN_USERS_QUERY, UPDATE_GLOBAL_ROLE_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { useDebounce } from '@/lib/hooks/use-debounce';
import { useLoadingTimeout } from '@/lib/hooks/use-loading-timeout';
import { DataTable, ColumnDef } from '@/components/admin/data-table';
import { BulkActionsToolbar, executeBulkAction } from '@/components/admin/bulk-actions';
import type { BulkActionResult } from '@/components/admin/bulk-actions';
import { generateCsvExport, downloadCsv, isExportDisabled, USER_CSV_COLUMNS } from '@/lib/csv-export';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROLE_BADGE: Record<string, string> = {
  SUPERADMIN: 'bg-primary/20 text-primary border-primary/30',
  SUPPORT: 'bg-accent/20 text-accent border-accent/30',
  USER: 'bg-muted text-foreground-secondary border-border',
  MANAGER: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
};

const GLOBAL_ROLES = ['SUPERADMIN', 'SUPPORT', 'USER', 'MANAGER'] as const;

const PAGE_SIZE = 20;

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const t = useTranslations('users');
  const tc = useTranslations('common');

  // Role-based UI gating
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';

  // Debounce search input (300ms)
  const debouncedSearch = useDebounce(search, 300);

  const { data, loading, error, fetchMore, refetch } = useQuery<UsersData>(ADMIN_USERS_QUERY, {
    variables: { search: debouncedSearch || undefined, first: PAGE_SIZE },
    notifyOnNetworkStatusChange: true,
  });

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);

  const pageInfo = data?.users?.pageInfo;

  // Apply client-side role filter (backend doesn't support role filter param)
  const users = useMemo(() => {
    const allUsers = data?.users?.edges?.map((edge) => edge.node) ?? [];
    return roleFilter ? allUsers.filter((user) => user.globalRole === roleFilter) : allUsers;
  }, [data?.users?.edges, roleFilter]);

  // Load more handler using fetchMore
  const handleLoadMore = useCallback(() => {
    if (!pageInfo?.endCursor) return;
    fetchMore({
      variables: { after: pageInfo.endCursor },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult) return prev;
        return {
          users: {
            ...fetchMoreResult.users,
            edges: [...prev.users.edges, ...fetchMoreResult.users.edges],
          },
        };
      },
    });
  }, [fetchMore, pageInfo?.endCursor]);

  // CSV export
  const handleExportCsv = useCallback(() => {
    if (isExportDisabled(users.length)) return;
    const { content, filename, truncated } = generateCsvExport(
      users as unknown as Record<string, unknown>[],
      USER_CSV_COLUMNS,
      'users',
      selectedIds,
      (item) => String(item.id),
    );
    if (truncated) {
      // eslint-disable-next-line no-console
      console.warn('CSV export truncated to 10,000 rows');
    }
    downloadCsv(content, filename);
  }, [users, selectedIds]);

  // Bulk role assignment
  const [updateRole] = useMutation(UPDATE_GLOBAL_ROLE_MUTATION);

  const handleAssignRole = useCallback(async (role: string): Promise<BulkActionResult> => {
    const ids = [...selectedIds];
    const identifiers = ids.map((id) => {
      const user = users.find((u) => u.id === id);
      return user?.username ?? id;
    });

    const result = await executeBulkAction(ids, identifiers, (userId) =>
      updateRole({ variables: { userId, role } }),
    );

    setSelectedIds(new Set());
    refetch();
    return result;
  }, [selectedIds, users, updateRole, refetch]);

  // Column definitions for DataTable
  const columns: ColumnDef<User>[] = useMemo(() => {
    const cols: ColumnDef<User>[] = [
      {
        key: 'user',
        header: t('columns.user'),
        render: (user) => (
          <div>
            <p className="font-medium text-foreground">{user.username}</p>
            <p className="text-foreground-secondary text-xs">{user.email}</p>
          </div>
        ),
      },
      {
        key: 'role',
        header: t('columns.role'),
        render: (user) => (
          <span
            className={[
              'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
              ROLE_BADGE[user.globalRole] ?? ROLE_BADGE['USER'],
            ].join(' ')}
          >
            {user.globalRole}
          </span>
        ),
      },
      {
        key: 'verified',
        header: t('columns.verified'),
        render: (user) => (
          <span className={user.verified ? 'text-green-400' : 'text-foreground-secondary'}>
            {user.verified ? tc('yes') : tc('no')}
          </span>
        ),
      },
      {
        key: 'joined',
        header: t('columns.joined'),
        render: (user) => (
          <span className="text-foreground-secondary">
            {new Date(user.createdAt).toLocaleDateString()}
          </span>
        ),
      },
      {
        key: 'actions',
        header: t('columns.actions'),
        render: (user) => (
          <Link
            href={`/users/${user.id}`}
            className="text-primary hover:underline text-xs"
          >
            {tc('view')}
          </Link>
        ),
      },
    ];
    return cols;
  }, [t, tc]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      {/* Role filter dropdown */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={roleFilter}
          aria-label={t('filterByRole')}
          onChange={(e) => setRoleFilter(e.target.value)}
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

      {/* Bulk Actions Toolbar — only visible for SUPERADMIN */}
      {isSuperAdmin && (
        <BulkActionsToolbar
          selectedCount={selectedIds.size}
          onClearSelection={() => setSelectedIds(new Set())}
          onExportCsv={handleExportCsv}
          onAssignRole={handleAssignRole}
          availableRoles={[...GLOBAL_ROLES]}
          showRoleAction
        />
      )}

      {/* DataTable with search, selection, and pagination */}
      <DataTable<User>
        data={users}
        loading={loading}
        error={timedOut ? { message: tc('timeoutError') } : (error ?? null)}
        columns={columns}
        hasNextPage={pageInfo?.hasNextPage ?? false}
        onLoadMore={handleLoadMore}
        selectable={isSuperAdmin}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        getId={(user) => user.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('searchPlaceholder')}
        emptyMessage={t('noUsersFound')}
        onRetry={() => refetch()}
      />
    </div>
  );
}
