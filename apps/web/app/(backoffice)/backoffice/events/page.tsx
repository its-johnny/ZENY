'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { ADMIN_EVENTS_QUERY, PUBLISH_EVENT_MUTATION, ARCHIVE_EVENT_MUTATION } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { DataTable, ColumnDef } from '@/components/backoffice/data-table';
import { BulkActionsToolbar, executeBulkAction } from '@/components/backoffice/bulk-actions';
import type { BulkActionResult } from '@/components/backoffice/bulk-actions';
import { useDebounce } from '@/lib/backoffice/hooks/use-debounce';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { generateCsvExport, downloadCsv, isExportDisabled, EVENT_CSV_COLUMNS } from '@/lib/backoffice/csv-export';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface EventNode {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  visibility: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  company: { id: string; name: string };
  venue: { id: string; name: string };
  ticketTypes: { soldCount: number }[];
}

interface EventEdge {
  node: EventNode;
  cursor: string;
}

interface EventsData {
  events: {
    edges: EventEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VISIBILITY_OPTIONS = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;

const VISIBILITY_BADGE: Record<string, string> = {
  DRAFT: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
  PUBLISHED: 'bg-green-500/20 text-green-600 border-green-500/30',
  ARCHIVED: 'bg-muted text-foreground-secondary border-border',
};

const PAGE_SIZE = 20;

// ---------------------------------------------------------------------------
// Events Page
// ---------------------------------------------------------------------------

export default function EventsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const t = useTranslations('events');

  const debouncedSearch = useDebounce(search, 300);

  const { data, loading, error, fetchMore, refetch } = useQuery<EventsData>(ADMIN_EVENTS_QUERY, {
    variables: {
      search: debouncedSearch || undefined,
      visibility: visibilityFilter || undefined,
      first: PAGE_SIZE,
    },
  });

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);
  const tc = useTranslations('common');

  const events: EventNode[] = useMemo(() => {
    return data?.events?.edges?.map((e) => e.node) ?? [];
  }, [data]);

  const pageInfo = data?.events?.pageInfo;

  // Reset pagination when search or filter changes
  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const handleVisibilityChange = useCallback((value: string) => {
    setVisibilityFilter(value);
  }, []);

  // Load more (cursor pagination)
  const handleLoadMore = useCallback(() => {
    if (!pageInfo?.endCursor) return;
    fetchMore({
      variables: { after: pageInfo.endCursor },
      // Append the new page instead of replacing the current one.
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult?.events) return prev;
        return {
          events: {
            ...fetchMoreResult.events,
            edges: [...(prev.events?.edges ?? []), ...fetchMoreResult.events.edges],
          },
        };
      },
    });
  }, [pageInfo, fetchMore]);

  // Row click navigation
  const handleRowClick = useCallback(
    (event: EventNode) => {
      router.push(`/backoffice/events/${event.id}`);
    },
    [router],
  );

  // Bulk actions
  const [publishEvent] = useMutation(PUBLISH_EVENT_MUTATION);
  const [archiveEvent] = useMutation(ARCHIVE_EVENT_MUTATION);

  const handleExportCsv = useCallback(() => {
    if (isExportDisabled(events.length)) return;
    // Flatten nested fields for CSV export
    const exportData = events.map((ev) => ({
      ...ev,
      companyName: ev.company?.name ?? '',
      venueName: ev.venue?.name ?? '',
      ticketCount: getTicketCount(ev),
    }));
    const { content, filename, truncated } = generateCsvExport(
      exportData as unknown as Record<string, unknown>[],
      EVENT_CSV_COLUMNS,
      'events',
      selectedIds,
      (item) => String(item.id),
    );
    if (truncated) {
      console.warn('CSV export truncated to 10,000 rows');
    }
    downloadCsv(content, filename);
  }, [events, selectedIds]);

  const handlePublish = useCallback(async (): Promise<BulkActionResult> => {
    const ids = [...selectedIds];
    const identifiers = ids.map((id) => {
      const event = events.find((ev) => ev.id === id);
      return event?.title ?? id;
    });

    const result = await executeBulkAction(ids, identifiers, (id) =>
      publishEvent({ variables: { eventId: id } }),
    );

    setSelectedIds(new Set());
    refetch();
    return result;
  }, [selectedIds, events, publishEvent, refetch]);

  const handleArchive = useCallback(async (): Promise<BulkActionResult> => {
    const ids = [...selectedIds];
    const identifiers = ids.map((id) => {
      const event = events.find((ev) => ev.id === id);
      return event?.title ?? id;
    });

    const result = await executeBulkAction(ids, identifiers, (id) =>
      archiveEvent({ variables: { eventId: id } }),
    );

    setSelectedIds(new Set());
    refetch();
    return result;
  }, [selectedIds, events, archiveEvent, refetch]);

  // Compute ticket count for an event
  const getTicketCount = (event: EventNode): number => {
    return event.ticketTypes?.reduce((sum, tt) => sum + tt.soldCount, 0) ?? 0;
  };

  // Column definitions
  const columns: ColumnDef<EventNode>[] = useMemo(
    () => [
      {
        key: 'title',
        header: t('columns.title'),
        render: (event: EventNode) => (
          <button
            type="button"
            className="text-left font-medium text-foreground hover:text-primary hover:underline cursor-pointer"
            onClick={() => handleRowClick(event)}
          >
            {event.title}
          </button>
        ),
      },
      {
        key: 'company',
        header: t('columns.company'),
        render: (event: EventNode) => (
          <span className="text-foreground-secondary">{event.company?.name ?? '—'}</span>
        ),
      },
      {
        key: 'venue',
        header: t('columns.venue'),
        render: (event: EventNode) => (
          <span className="text-foreground-secondary">{event.venue?.name ?? '—'}</span>
        ),
      },
      {
        key: 'startDate',
        header: t('columns.startDate'),
        render: (event: EventNode) => (
          <span className="text-foreground-secondary">
            {new Date(event.startDate).toLocaleDateString()}
          </span>
        ),
      },
      {
        key: 'visibility',
        header: t('columns.visibility'),
        render: (event: EventNode) => (
          <span
            className={[
              'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
              VISIBILITY_BADGE[event.visibility] ?? VISIBILITY_BADGE['DRAFT'],
            ].join(' ')}
          >
            {t(`visibility.${event.visibility.toLowerCase()}`)}
          </span>
        ),
      },
      {
        key: 'ticketCount',
        header: t('columns.ticketCount'),
        render: (event: EventNode) => (
          <span className="text-foreground-secondary">{getTicketCount(event)}</span>
        ),
      },
    ],
    [t, handleRowClick],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
        </div>
        <Button asChild>
          <Link href="/backoffice/events/create">{t('newEvent')}</Link>
        </Button>
      </div>

      {/* Visibility filter */}
      <div className="flex flex-wrap gap-3 items-end">
        <select
          value={visibilityFilter}
          aria-label={t('filterByVisibility')}
          onChange={(e) => handleVisibilityChange(e.target.value)}
          className="rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">{t('allVisibilities')}</option>
          {VISIBILITY_OPTIONS.map((v) => (
            <option key={v} value={v}>
              {t(`visibility.${v.toLowerCase()}`)}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Actions Toolbar */}
      <BulkActionsToolbar
        selectedCount={selectedIds.size}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportCsv={handleExportCsv}
        onPublish={handlePublish}
        onArchive={handleArchive}
        showPublishAction
        showArchiveAction
      />

      {/* DataTable */}
      <DataTable<EventNode>
        data={events}
        loading={loading}
        error={timedOut ? { message: tc('timeoutError') } : (error ?? null)}
        columns={columns}
        hasNextPage={pageInfo?.hasNextPage ?? false}
        onLoadMore={handleLoadMore}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        getId={(event) => event.id}
        searchValue={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder={t('searchPlaceholder')}
        emptyMessage={t('noEventsFound')}
        onRetry={() => refetch()}
      />
    </div>
  );
}
