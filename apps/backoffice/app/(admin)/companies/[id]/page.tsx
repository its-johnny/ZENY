'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useQuery } from '@apollo/client/react';
import { ADMIN_COMPANY_QUERY } from '@zeny/api-client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Manager {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: string;
}

interface CompanyDetail {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string;
  website: string | null;
  settings: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  managers: Manager[];
}

interface CompanyDetailData {
  company: CompanyDetail | null;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, loading, error } = useQuery<CompanyDetailData>(ADMIN_COMPANY_QUERY, {
    variables: { id },
    skip: !id,
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-foreground-secondary">Loading company…</p>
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

  const company = data?.company;

  if (!company) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-foreground-secondary">Company not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <BackLink />

      {/* Header */}
      <div className="flex items-center gap-4">
        {company.logoUrl ? (
          <Image
            src={company.logoUrl}
            alt={company.name}
            width={56}
            height={56}
            className="h-14 w-14 rounded-lg object-cover border border-border"
            unoptimized
          />
        ) : (
          <div className="h-14 w-14 rounded-lg bg-background-surface border border-border flex items-center justify-center text-xl font-bold text-foreground-secondary">
            {company.name[0]?.toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-foreground">{company.name}</h1>
          {company.description && (
            <p className="text-foreground-secondary mt-0.5 text-sm">{company.description}</p>
          )}
        </div>
      </div>

      {/* Details */}
      <section
        aria-labelledby="details-heading"
        className="rounded-lg border border-border divide-y divide-border"
      >
        <SectionHeader id="details-heading">Details</SectionHeader>
        <DetailRow label="Contact email" value={company.contactEmail} />
        <DetailRow
          label="Website"
          value={
            company.website ? (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {company.website}
              </a>
            ) : (
              '—'
            )
          }
        />
        <DetailRow label="Created" value={new Date(company.createdAt).toLocaleString()} />
        <DetailRow label="Last updated" value={new Date(company.updatedAt).toLocaleString()} />
      </section>

      {/* Managers */}
      <section
        aria-labelledby="managers-heading"
        className="rounded-lg border border-border"
      >
        <SectionHeader id="managers-heading">
          Managers ({company.managers.length})
        </SectionHeader>
        {company.managers.length === 0 ? (
          <p className="px-4 py-4 text-sm text-foreground-secondary">No managers assigned.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-background-surface">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  User
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  Role
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {company.managers.map((manager: Manager) => (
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
                  <td className="px-4 py-3">
                    <Link
                      href={`/users/${manager.id}`}
                      className="text-primary hover:underline text-xs"
                    >
                      View user
                    </Link>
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
      href="/companies"
      className="inline-flex items-center gap-1 text-sm text-foreground-secondary hover:text-foreground transition-colors"
    >
      ← Back to Companies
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

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center px-4 py-3 gap-4">
      <span className="w-36 flex-shrink-0 text-sm text-foreground-secondary">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}
