'use client';

import { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ADMIN_COMPANIES_QUERY, CREATE_COMPANY_MUTATION } from '@zeny/api-client';
import { DataTable, ColumnDef } from '@/components/backoffice/data-table';
import { BulkActionsToolbar } from '@/components/backoffice/bulk-actions';
import { useDebounce } from '@/lib/backoffice/hooks/use-debounce';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { useAuthStore } from '@/lib/auth/token-store';
import { generateCsvExport, downloadCsv, isExportDisabled, COMPANY_CSV_COLUMNS } from '@/lib/backoffice/csv-export';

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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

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

  const [createCompany, { loading: creating }] = useMutation(CREATE_COMPANY_MUTATION);

  const handleCreateCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('El nombre de la empresa es obligatorio.');
      return;
    }
    if (!formEmail.trim()) {
      setFormError('El correo de contacto es obligatorio.');
      return;
    }

    try {
      await createCompany({
        variables: {
          input: {
            name: formName.trim(),
            contactEmail: formEmail.trim(),
            website: formWebsite.trim() || null,
            description: formDesc.trim() || null,
          },
        },
      });
      setIsModalOpen(false);
      setFormName('');
      setFormEmail('');
      setFormWebsite('');
      setFormDesc('');
      refetch();
    } catch (err: any) {
      setFormError(err.message || 'Error al crear la empresa.');
    }
  };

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
      router.push(`/backoffice/companies/${company.id}`);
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-foreground-secondary mt-1">{t('backofficeSubtitle')}</p>
        </div>
        {isSuperAdmin && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity text-sm font-medium"
          >
            + Crear Empresa
          </button>
        )}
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-background-surface border border-border shadow-2xl rounded-xl max-w-md w-full p-6 space-y-4 transform transition-all scale-100 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h2 className="text-lg font-bold text-foreground">Crear Nueva Empresa</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-foreground-secondary hover:text-foreground p-1 text-sm font-medium"
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCompanySubmit} className="space-y-4">
              {formError && (
                <div className="p-3 text-sm rounded bg-red-500/10 border border-red-500/20 text-red-400">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-foreground-secondary uppercase tracking-wider mb-1">
                  Nombre de la Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Ej. Zeny Corp"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground-secondary uppercase tracking-wider mb-1">
                  Correo de Contacto *
                </label>
                <input
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="ejemplo@zeny.es"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground-secondary uppercase tracking-wider mb-1">
                  Sitio Web (Opcional)
                </label>
                <input
                  type="url"
                  value={formWebsite}
                  onChange={(e) => setFormWebsite(e.target.value)}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="https://zeny.es"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground-secondary uppercase tracking-wider mb-1">
                  Descripción (Opcional)
                </label>
                <textarea
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  placeholder="Detalles sobre la empresa..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-border text-foreground rounded-md hover:bg-input transition-colors text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating ? 'Creando...' : 'Crear Empresa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
