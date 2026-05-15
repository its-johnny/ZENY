'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ADMIN_COMPANIES_QUERY } from '@zeny/api-client';

interface Company {
  id: string;
  name: string;
  contactEmail: string;
  website: string | null;
  logoUrl: string | null;
  createdAt: string;
}

interface CompaniesData {
  companies: {
    edges: { node: Company; cursor: string }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [after, setAfter] = useState<string | null>(null);
  const t = useTranslations('companies');
  const tc = useTranslations('common');

  const { data, loading, error } = useQuery<CompaniesData>(ADMIN_COMPANIES_QUERY, {
    variables: { search: search || undefined, first: 20, after },
  });

  const companies = data?.companies?.edges?.map((e: { node: Company }) => e.node) ?? [];
  const pageInfo = data?.companies?.pageInfo;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      <div className="flex gap-3">
        <input
          type="search"
          placeholder={t('searchPlaceholder')}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setAfter(null); }}
          className="flex-1 max-w-sm rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring"
        />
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
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.company')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.contactEmail')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.website')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.created')}</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">{t('columns.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-foreground-secondary">
                  {tc('loading')}
                </td>
              </tr>
            )}
            {!loading && companies.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-foreground-secondary">
                  {t('noCompaniesFound')}
                </td>
              </tr>
            )}
            {companies.map((company: Company) => (
              <tr key={company.id} className="hover:bg-background-surface/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {company.logoUrl ? (
                      <Image
                        src={company.logoUrl}
                        alt={company.name}
                        width={32}
                        height={32}
                        className="h-8 w-8 rounded object-cover border border-border"
                        unoptimized
                      />
                    ) : (
                      <div className="h-8 w-8 rounded bg-background-surface border border-border flex items-center justify-center text-xs font-bold text-foreground-secondary">
                        {company.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="font-medium text-foreground">{company.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-foreground-secondary">{company.contactEmail}</td>
                <td className="px-4 py-3">
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-xs"
                    >
                      {company.website}
                    </a>
                  ) : (
                    <span className="text-foreground-secondary">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {new Date(company.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/companies/${company.id}`}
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
