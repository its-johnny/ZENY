'use client';

import { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ADMIN_COMPANIES_QUERY } from '@zeny/api-client';
import { DataTable, ColumnDef } from '@/components/admin/data-table';
import { BulkActionsToolbar } from '@/components/admin/bulk-actions';
import { useDebounce } from '@/lib/hooks/use-debounce';
import { useLoadingTimeout } from '@/lib/hooks/use-loading-timeout';
import { useAuthStore } from '@/lib/auth/token-store';
import { generateCsvExport, downloadCsv, isExportDisabled, COMPANY_CSV_COLUMNS } from '@/lib/csv-export';

interface Company {
  id: string;
  name: string;
  contactEmail: string;
  website: string | null;
  logoUrl: string | null;
  createdAt: string;
  managers: { id: string }[];
}

interface CompaniesData {
  companies: {
    edges: { node: Company; cursor: string }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const debouncedSearch = useDebounce(search, 300);
  const t = useTranslations('companies');
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isSuperAdmin = user?.globalRole === 'SUPERADMIN';

  const { data, loading, error, fetchMore, refetch } = useQuery<CompaniesData>(
    ADMIN_COMPANIES_QUERY,
    {
      variables: { search: debouncedSearch || undefined, first: 20 },
    },
  );

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);
  const tc = useTranslations('common');

  const companies = useMemo(
    () => data?.companies?.edges?.map((e) => e.node) ?? [],
    [data],
  );
  const pageInfo = data?.companies?.pageInfo;

  const handleLoadMore = useCallback(() => {
    if (!pageInfo?.endCursor) return;
    fetchMore({
      variables: { after: pageInfo.endCursor },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult) return prev;
        return {
          companies: {
            ...fetchMoreResult.companies,
            edges: [...prev.companies.edges, ...fetchMoreResult.companies.edges],
          },
        };
      },
    });
  }, [fetchMore, pageInfo?.endCursor]);

  const handleRowClick = useCallback(
    (company: Company) => {
      router.push(`/companies/${company.id}`);
    },
    [router],
  );

  const handleExportCsv = useCallback(() => {
    if (isExportDisabled(companies.length)) return;
    // Flatten nested fields for CSV export
    const exportData = companies.map((c) => ({
      ...c,
      memberCount: c.managers?.length ?? 0,
    }));
    const { content, filename, truncated } = generateCsvExport(
      exportData as unknown as Record<string, unknown>[],
      COMPANY_CSV_COLUMNS,
      'companies',
      selectedIds,
      (item) => String(item.id),
    );
    if (truncated) {
      // eslint-disable-next-line no-console
      console.warn('CSV export truncated to 10,000 rows');
    }
    downloadCsv(content, filename);
    setSelectedIds(new Set());
  }, [companies, selectedIds]);

  const columns: ColumnDef<Company>[] = useMemo(
    () => [
      {
        key: 'name',
        header: t('columns.company'),
        render: (company) => (
          <button
            type="button"
            className="flex items-center gap-3 text-left w-full hover:underline"
            onClick={() => handleRowClick(company)}
          >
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
          </button>
        ),
      },
      {
        key: 'contactEmail',
        header: t('columns.contactEmail'),
        render: (company) => (
          <span className="text-foreground-secondary">{company.contactEmail}</span>
        ),
      },
      {
        key: 'website',
        header: t('columns.website'),
        render: (company) =>
          company.website ? (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              {company.website}
            </a>
          ) : (
            <span className="text-foreground-secondary">—</span>
          ),
      },
      {
        key: 'members',
        header: t('columns.members'),
        render: (company) => (
          <span className="text-foreground-secondary">
            {company.managers?.length ?? 0}
          </span>
        ),
      },
      {
        key: 'createdAt',
        header: t('columns.created'),
        render: (company) => (
          <span className="text-foreground-secondary">
            {new Date(company.createdAt).toLocaleDateString()}
          </span>
        ),
      },
    ],
    [t, handleRowClick],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      {/* Bulk Actions Toolbar (only for SUPERADMIN) */}
      {isSuperAdmin && (
        <BulkActionsToolbar
          selectedCount={selectedIds.size}
          onClearSelection={() => setSelectedIds(new Set())}
          onExportCsv={handleExportCsv}
        />
      )}

      <DataTable<Company>
        data={companies}
        loading={loading}
        error={timedOut ? { message: tc('timeoutError') } : (error ?? null)}
        columns={columns}
        hasNextPage={pageInfo?.hasNextPage ?? false}
        onLoadMore={handleLoadMore}
        selectable={isSuperAdmin}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        getId={(company) => company.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('searchPlaceholder')}
        emptyMessage={t('noCompaniesFound')}
        onRetry={() => refetch()}
      />
    </div>
  );
}
