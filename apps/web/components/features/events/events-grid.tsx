'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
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
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const currentCursor = cursorStack[cursorStack.length - 1];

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
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-48 rounded-lg bg-background-card animate-pulse border border-border"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-foreground-secondary">
          Failed to load events. Please try again.
        </p>
      </div>
    );
  }

  const events = data?.events?.edges?.map((edge) => edge.node) ?? [];
  const hasNext = data?.events?.pageInfo?.hasNextPage ?? false;
  const endCursor = data?.events?.pageInfo?.endCursor ?? null;
  const hasPrev = cursorStack.length > 0;

  const goNext = () => {
    if (endCursor) setCursorStack((stack) => [...stack, endCursor]);
  };

  const goPrev = () => {
    setCursorStack((stack) => stack.slice(0, -1));
  };

  if (events.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-foreground-secondary">No events found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {events.map((event) => (
          <EventCard
            key={event.id}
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
        ))}
      </div>
      {(hasPrev || hasNext) && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={goPrev}
            disabled={!hasPrev}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={goNext}
            disabled={!hasNext}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
