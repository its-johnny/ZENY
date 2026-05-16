'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { SEARCH_EVENTS_QUERY, PUBLISH_EVENT_MUTATION, ARCHIVE_EVENT_MUTATION } from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { BulkActionsToolbar } from '@/components/admin/bulk-actions';
import { objectsToCsv, downloadCsv } from '@/lib/csv-export';

interface EventNode {
  id: string;
  title: string;
  startDate: string;
}

interface EventEdge {
  node: EventNode;
}

export default function EventsPage() {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const t = useTranslations('events');
  const tc = useTranslations('common');

  const { data, loading, refetch } = useQuery<{
    searchEvents: { edges: EventEdge[] };
  }>(SEARCH_EVENTS_QUERY, {
    variables: { search, first: 50 },
  });

  const events = data?.searchEvents?.edges?.map((e: EventEdge) => e.node) ?? [];

  const allSelected = events.length > 0 && events.every((ev: EventNode) => selectedIds.has(ev.id));

  const toggleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(events.map((ev: EventNode) => ev.id)));
    }
  }, [allSelected, events]);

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
    const selectedEvents = events.filter((ev: EventNode) => selectedIds.has(ev.id));
    const csv = objectsToCsv(selectedEvents, [
      { key: 'id', header: 'ID' },
      { key: 'title', header: 'Title' },
      { key: 'startDate', header: 'Start Date' },
    ]);
    downloadCsv(csv, `events-export-${new Date().toISOString().slice(0, 10)}.csv`);
  }, [events, selectedIds]);

  const [publishEvent] = useMutation(PUBLISH_EVENT_MUTATION);
  const [archiveEvent] = useMutation(ARCHIVE_EVENT_MUTATION);

  const handleChangeVisibility = useCallback(async (visible: boolean) => {
    const ids = [...selectedIds];
    const mutation = visible ? publishEvent : archiveEvent;

    await Promise.allSettled(
      ids.map((id) => mutation({ variables: { id } }))
    );

    setSelectedIds(new Set());
    refetch();
  }, [selectedIds, publishEvent, archiveEvent, refetch]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <Button asChild>
          <a href="/events/new">{t('newEvent')}</a>
        </Button>
      </div>

      <Input
        placeholder={t('searchPlaceholder')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      {/* Bulk Actions Toolbar */}
      <BulkActionsToolbar
        selectedCount={selectedIds.size}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportCsv={handleExportCsv}
        onChangeVisibility={handleChangeVisibility}
        showVisibilityAction
      />

      {loading && (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {!loading && events.length === 0 && (
        <p className="text-sm text-foreground-secondary">{t('noEventsFound')}</p>
      )}

      {!loading && events.length > 0 && (
        <div className="space-y-2">
          {/* Select All */}
          <div className="flex items-center gap-2 px-4 py-2">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              aria-label={t('selectAll')}
              className="rounded border-border"
            />
            <span className="text-sm text-foreground-secondary">{tc('selectAll')}</span>
          </div>

          <ul className="space-y-2">
            {events.map((event: EventNode) => (
              <li
                key={event.id}
                className="flex items-center justify-between rounded-lg border border-border bg-background-card px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(event.id)}
                    onChange={() => toggleSelect(event.id)}
                    aria-label={`${t('selectEvent')} ${event.title}`}
                    className="rounded border-border"
                  />
                  <div>
                    <p className="font-medium text-foreground">{event.title}</p>
                    <p className="text-xs text-foreground-secondary">
                      {new Date(event.startDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    {t('publish')}
                  </Button>
                  <Button size="sm" variant="outline">
                    {t('archive')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
