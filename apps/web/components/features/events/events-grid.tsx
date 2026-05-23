'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { EVENTS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { EventCard } from './event-card';

const PAGE_SIZE = 12;

interface EventsGridProps {
  searchParams: {
    search?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
  };
}

interface EventNode {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  startDate: string;
  endDate: string;
  company: { id: string; name: string };
  venue?: { id: string; name: string; address: string } | null;
}

interface EventEdge {
  node: EventNode;
  cursor: string;
}

interface EventsConnection {
  edges: EventEdge[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

export function EventsGrid({ searchParams }: EventsGridProps) {
  const t = useTranslations('events');
  const tCommon = useTranslations('common');
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const currentCursor = cursorStack[cursorStack.length - 1];

  // Reset pagination cursor stack when filters change.
  const prevFilterKey = useRef<string>('');
  const filterKey = JSON.stringify(searchParams);
  useEffect(() => {
    if (prevFilterKey.current && prevFilterKey.current !== filterKey) {
      setCursorStack([]);
    }
    prevFilterKey.current = filterKey;
  }, [filterKey]);

  const filter: Record<string, unknown> = { visibility: 'PUBLISHED' };
  if (searchParams.search) filter['search'] = searchParams.search;
  if (searchParams.category) filter['category'] = searchParams.category;
  if (searchParams.dateFrom) filter['dateFrom'] = searchParams.dateFrom;
  if (searchParams.dateTo) filter['dateTo'] = searchParams.dateTo;

  const { data, loading, error } = useQuery<{ events: EventsConnection }>(
    EVENTS_QUERY,
    {
      variables: {
        filter,
        first: PAGE_SIZE,
        after: currentCursor ?? null,
      },
    },
  );

  if (loading) {
    return (
      /* role="status" announces loading to screen readers (43.2) */
      <div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        role="status"
        aria-label={t('loadingEvents')}
        aria-busy="true"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-48 rounded-lg bg-background-card animate-pulse border border-border"
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12" role="alert">
        <p className="text-foreground-secondary">
          {t('loadFailed')}
        </p>
      </div>
    );
  }

  const events = data?.events?.edges?.map((edge: EventEdge) => edge.node) ?? [];
  const hasNext = data?.events?.pageInfo?.hasNextPage ?? false;
  const endCursor = data?.events?.pageInfo?.endCursor ?? null;
  const hasPrev = cursorStack.length > 0;
  const page = cursorStack.length + 1;

  const goNext = () => {
    if (endCursor) setCursorStack((stack) => [...stack, endCursor]);
  };

  const goPrev = () => {
    setCursorStack((stack) => stack.slice(0, -1));
  };

  if (events.length === 0) {
    return (
      <div className="text-center py-12" role="status">
        <p className="text-foreground-secondary">{t('noEventsFound')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Semantic list of event cards (43.1) */}
      <ul
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 list-none p-0"
        aria-label={t('title')}
      >
        {events.map((event: EventNode) => (
          <li key={event.id}>
            <EventCard
              id={event.id}
              title={event.title}
              description={event.description}
              category={event.category}
              startDate={event.startDate}
              endDate={event.endDate}
              companyName={event.company.name}
              venueName={event.venue?.name}
              venueAddress={event.venue?.address}
            />
          </li>
        ))}
      </ul>

      {(hasPrev || hasNext) && (
        /* Pagination nav landmark (43.1, 43.2) */
        <nav className="flex items-center justify-center gap-2" aria-label={t('pagination')}>
          <Button
            variant="outline"
            size="sm"
            onClick={goPrev}
            disabled={!hasPrev}
            aria-label={t('goToPrevious')}
          >
            {tCommon('previous')}
          </Button>
          <span className="text-sm text-foreground-secondary" aria-live="polite">
            {t('page', { page })}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={goNext}
            disabled={!hasNext}
            aria-label={t('goToNext')}
          >
            {tCommon('next')}
          </Button>
        </nav>
      )}
    </div>
  );
}
