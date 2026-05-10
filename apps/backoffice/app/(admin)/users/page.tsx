'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { ADMIN_USERS_QUERY } from '@zeny/api-client';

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

  const { data, loading, error } = useQuery<UsersData>(ADMIN_USERS_QUERY, {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Users</h1>
        <p className="text-foreground-secondary mt-1">Manage all platform users</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search by email or username..."
          value={search}
          aria-label="Search users"
          onChange={(e) => { setSearch(e.target.value); setAfter(null); }}
          className="flex-1 min-w-[200px] max-w-sm rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <select
          value={roleFilter}
          aria-label="Filter by role"
          onChange={(e) => { setRoleFilter(e.target.value); setAfter(null); }}
          className="rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All roles</option>
          {GLOBAL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
          <p className="text-destructive text-sm">{error.message}</p>
        </div>
      )}

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">User</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Role</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Verified</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Joined</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-foreground-secondary">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-foreground-secondary">
                  No users found
                </td>
              </tr>
            )}
            {users.map((user: User) => (
              <tr key={user.id} className="hover:bg-background-surface/50 transition-colors">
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
                    {user.verified ? 'Yes' : 'No'}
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
                    View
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
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
