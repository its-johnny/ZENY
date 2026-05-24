'use client';

import { Fragment, useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { AUDIT_LOGS_QUERY } from '@zeny/api-client';
import { Button, Card } from '@zeny/ui';
import { ErrorDisplay } from '@/components/backoffice/error-display';
import { TableSkeleton } from '@/components/backoffice/table-skeleton';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { auditLogFilterSchema } from '@/lib/backoffice/validation/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuditLogUser {
  id: string;
  email: string;
  username: string;
}

interface AuditLog {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: AuditLogUser | null;
}

interface AuditLogsData {
  auditLogs: {
    entries: AuditLog[];
    total: number;
    hasNextPage: boolean;
  };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAGE_SIZE = 50;

const ACTION_TYPES = [
  'user_created',
  'role_changed',
  'company_created',
  'event_published',
  'account_deleted',
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'REGISTER',
  'PASSWORD_RESET',
  'ROLE_CHANGE',
  'PUBLISH',
  'ARCHIVE',
] as const;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AuditLogsPage() {
  const [userId, setUserId] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const t = useTranslations('auditLogs');
  const tc = useTranslations('common');

  // Date range validation
  const dateRangeError = useMemo(() => {
    if (!from || !to) return null;
    const fromDate = new Date(from);
    const toDate = new Date(to);
    // Validate using the schema logic: start date cannot be after end date
    const result = auditLogFilterSchema.safeParse({
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
    });
    if (!result.success) {
      return t('invalidDateRange');
    }
    return null;
  }, [from, to, t]);

  const { data, loading, error, refetch } = useQuery<AuditLogsData>(AUDIT_LOGS_QUERY, {
    variables: {
      userId: userId || undefined,
      action: action || undefined,
      from: from ? new Date(from).toISOString() : undefined,
      to: to ? new Date(to).toISOString() : undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    },
    // Skip query if date range is invalid
    skip: !!dateRangeError,
  });

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);

  const logs = data?.auditLogs?.entries ?? [];
  const total = data?.auditLogs?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleReset = () => {
    setUserId('');
    setAction('');
    setFrom('');
    setTo('');
    setPage(0);
    setExpandedId(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handlePreviousPage = () => {
    setPage((p) => Math.max(0, p - 1));
    setExpandedId(null);
  };

  const handleNextPage = () => {
    setPage((p) => p + 1);
    setExpandedId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
        </div>
        {!loading && !error && (
          <p className="text-sm text-foreground-secondary">
            {t('totalEntries', { count: total })}
          </p>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">{t('filters')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* User filter */}
          <div>
            <label htmlFor="filter-user-id" className="block text-xs text-foreground-secondary mb-1">
              {t('userId')}
            </label>
            <input
              id="filter-user-id"
              type="text"
              placeholder={t('userIdPlaceholder')}
              value={userId}
              onChange={(e) => { setUserId(e.target.value); setPage(0); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Action type filter */}
          <div>
            <label htmlFor="filter-action" className="block text-xs text-foreground-secondary mb-1">
              {t('action')}
            </label>
            <select
              id="filter-action"
              value={action}
              onChange={(e) => { setAction(e.target.value); setPage(0); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label={t('action')}
            >
              <option value="">{t('allActions')}</option>
              {ACTION_TYPES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Date range - From */}
          <div>
            <label htmlFor="filter-from" className="block text-xs text-foreground-secondary mb-1">
              {t('from')}
            </label>
            <input
              id="filter-from"
              type="datetime-local"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPage(0); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Date range - To */}
          <div>
            <label htmlFor="filter-to" className="block text-xs text-foreground-secondary mb-1">
              {t('to')}
            </label>
            <input
              id="filter-to"
              type="datetime-local"
              value={to}
              onChange={(e) => { setTo(e.target.value); setPage(0); }}
              className={`w-full rounded-md border px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
                dateRangeError
                  ? 'border-destructive bg-destructive/5'
                  : 'border-border bg-input'
              }`}
              aria-invalid={!!dateRangeError}
              aria-describedby={dateRangeError ? 'date-range-error' : undefined}
            />
            {dateRangeError && (
              <p id="date-range-error" className="mt-1 text-xs text-destructive" role="alert">
                {dateRangeError}
              </p>
            )}
          </div>
        </div>

        {/* Reset button */}
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
          >
            {tc('resetFilters')}
          </Button>
        </div>
      </Card>

      {/* Error state */}
      {(error || timedOut) && (
        <ErrorDisplay
          error={timedOut ? { message: tc('timeoutError') } : error!}
          onRetry={() => refetch()}
          isNetworkError={!timedOut && !!error && 'networkError' in error && !!error.networkError}
        />
      )}

      {/* Loading state */}
      {loading && !error && !timedOut && (
        <TableSkeleton rows={8} columns={6} />
      )}

      {/* Table */}
      {!loading && !error && !timedOut && (
        <>
          {logs.length === 0 ? (
            /* Empty state */
            <Card className="p-8">
              <div className="text-center">
                <p className="text-foreground-secondary text-sm">
                  {t('noLogsFound')}
                </p>
              </div>
            </Card>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm" role="table">
                <thead className="bg-background-surface">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary w-8">
                      <span className="sr-only">{t('columns.details')}</span>
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                      {t('columns.timestamp')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                      {t('columns.user')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                      {t('columns.action')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                      {t('columns.resource')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                      {t('columns.resourceId')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                      {t('columns.metadata')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log: AuditLog) => (
                    <Fragment key={log.id}>
                      <tr
                        className="hover:bg-background-surface/50 transition-colors cursor-pointer"
                        onClick={() => toggleExpand(log.id)}
                        aria-expanded={expandedId === log.id}
                        aria-controls={`metadata-${log.id}`}
                        role="row"
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleExpand(log.id); }}
                            aria-expanded={expandedId === log.id}
                            aria-controls={`metadata-${log.id}`}
                            aria-label={expandedId === log.id ? t('collapseEntry') : t('expandEntry')}
                            className="text-foreground-secondary hover:text-foreground transition-colors"
                          >
                            {expandedId === log.id ? (
                              <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-foreground-secondary text-xs whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          {log.user ? (
                            <div>
                              <Link
                                href={`/backoffice/users/${log.user.id}`}
                                className="text-primary hover:underline text-xs font-medium"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {log.user.username}
                              </Link>
                              <p className="text-foreground-secondary text-xs">{log.user.email}</p>
                            </div>
                          ) : (
                            <span className="text-foreground-secondary text-xs">{t('system')}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-background-surface border border-border text-foreground">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-foreground-secondary text-xs">
                          {log.resourceType}
                        </td>
                        <td className="px-4 py-3 text-foreground-secondary font-mono text-xs">
                          {log.resourceId ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-foreground-secondary text-xs">
                          {log.metadata && Object.keys(log.metadata).length > 0
                            ? `${Object.keys(log.metadata).length} fields`
                            : '—'}
                        </td>
                      </tr>
                      {expandedId === log.id && (
                        <tr id={`metadata-${log.id}`} role="row">
                          <td colSpan={7} className="px-4 py-3 bg-background-surface/30">
                            {log.metadata && Object.keys(log.metadata).length > 0 ? (
                              <pre className="text-xs text-foreground font-mono whitespace-pre-wrap break-all p-3 rounded-md bg-background-surface border border-border">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            ) : (
                              <p className="text-xs text-foreground-secondary italic">
                                {t('noLogsFound')}
                              </p>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-foreground-secondary">
                {tc('page')} {page + 1} {tc('of')} {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={page === 0}
                  aria-label={tc('previous')}
                >
                  {tc('previous')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={page >= totalPages - 1}
                  aria-label={tc('next')}
                >
                  {tc('next')}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
