'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client/react';
import { ADMIN_USER_QUERY, UPDATE_GLOBAL_ROLE_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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
  createdAt: string;
  updatedAt: string;
  companyRoles: CompanyRole[];
}

interface UserDetailData {
  user: UserDetail | null;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GLOBAL_ROLES = ['USER', 'SUPPORT', 'SUPERADMIN'] as const;

const ROLE_BADGE: Record<string, string> = {
  SUPERADMIN: 'bg-primary/20 text-primary border-primary/30',
  SUPPORT: 'bg-accent/20 text-accent border-accent/30',
  USER: 'bg-muted text-foreground-secondary border-border',
};

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';

  const [roleSuccess, setRoleSuccess] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  const { data, loading, error } = useQuery<UserDetailData>(ADMIN_USER_QUERY, {
    variables: { id },
    skip: !id,
  });

  const [updateGlobalRole, { loading: roleLoading }] = useMutation(
    UPDATE_GLOBAL_ROLE_MUTATION,
    {
      onCompleted: (result: { updateGlobalRole: { globalRole: string } }) => {
        setRoleSuccess(`Role updated to ${result.updateGlobalRole.globalRole}`);
        setRoleError(null);
      },
      onError: (err: { message: string }) => {
        setRoleError(err.message);
        setRoleSuccess(null);
      },
    },
  );

  const handleRoleChange = (newRole: string) => {
    setRoleSuccess(null);
    setRoleError(null);
    void updateGlobalRole({ variables: { userId: id, role: newRole } });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-foreground-secondary">Loading user…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
        <p className="text-destructive text-sm">{error.message}</p>
      </div>
    );
  }

  const user = data?.user;

  if (!user) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-foreground-secondary">User not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <BackLink />

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{user.username}</h1>
          <p className="text-foreground-secondary mt-0.5">{user.email}</p>
        </div>
        <span
          className={[
            'inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border',
            ROLE_BADGE[user.globalRole] ?? ROLE_BADGE['USER'],
          ].join(' ')}
          aria-label={`Role: ${user.globalRole}`}
        >
          {user.globalRole}
        </span>
      </div>

      {/* Profile details */}
      <section
        aria-labelledby="profile-heading"
        className="rounded-lg border border-border divide-y divide-border"
      >
        <SectionHeader id="profile-heading">Profile</SectionHeader>
        <DetailRow label="Email" value={user.email} />
        <DetailRow label="Username" value={user.username} />
        <DetailRow label="Phone" value={user.phone ?? '—'} />
        <DetailRow label="Phone verified" value={user.phoneVerified ? 'Yes' : 'No'} />
        <DetailRow label="Email verified" value={user.verified ? 'Yes' : 'No'} />
        <DetailRow label="Language" value={user.language} />
        <DetailRow label="Theme" value={user.theme} />
        <DetailRow label="Joined" value={new Date(user.createdAt).toLocaleString()} />
        <DetailRow label="Last updated" value={new Date(user.updatedAt).toLocaleString()} />
      </section>

      {/* Role assignment */}
      <section aria-labelledby="role-heading" className="rounded-lg border border-border">
        <SectionHeader id="role-heading">Global Role</SectionHeader>
        <div className="p-4 space-y-3">
          {isSuperAdmin ? (
            <>
              <p className="text-sm text-foreground-secondary">
                Change this user&apos;s platform-wide role. This action is audit-logged.
              </p>
              <div className="flex items-center gap-3">
                <select
                  aria-label="Change global role"
                  defaultValue={user.globalRole}
                  disabled={roleLoading}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                >
                  {GLOBAL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                {roleLoading && (
                  <span className="text-xs text-foreground-secondary">Saving…</span>
                )}
              </div>
              {roleSuccess && (
                <p role="status" className="text-sm text-green-400">
                  {roleSuccess}
                </p>
              )}
              {roleError && (
                <p role="alert" className="text-sm text-destructive">
                  {roleError}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-foreground-secondary">
              Current role:{' '}
              <span className="font-medium text-foreground">{user.globalRole}</span>.
              Role changes require SUPERADMIN access.
            </p>
          )}
        </div>
      </section>

      {/* Company roles */}
      <section
        aria-labelledby="company-roles-heading"
        className="rounded-lg border border-border"
      >
        <SectionHeader id="company-roles-heading">Company Roles</SectionHeader>
        {user.companyRoles.length === 0 ? (
          <p className="px-4 py-4 text-sm text-foreground-secondary">
            No company roles assigned.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-background-surface">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  Company
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  Role
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  Since
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {user.companyRoles.map((cr: CompanyRole) => (
                <tr key={cr.company.id} className="hover:bg-background-surface/50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/companies/${cr.company.id}`}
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
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function BackLink() {
  return (
    <Link
      href="/users"
      className="inline-flex items-center gap-1 text-sm text-foreground-secondary hover:text-foreground transition-colors"
    >
      ← Back to Users
    </Link>
  );
}

function SectionHeader({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3 bg-background-surface rounded-t-lg">
      <h2 id={id} className="text-sm font-semibold text-foreground">
        {children}
      </h2>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center px-4 py-3 gap-4">
      <span className="w-36 flex-shrink-0 text-sm text-foreground-secondary">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}
