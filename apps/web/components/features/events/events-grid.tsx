'use client';

import { useQuery } from '@apollo/client';
import { EVENTS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { EventCard } from './event-card';

const PAGE_SIZE = 12;

interface EventsGridProps {
  searchParams: {
    search?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  };
}

export function EventsGrid({ searchParams }: EventsGridProps) {
  const router = useRouter();
  const params = useSearchParams();
  const page = parseInt(searchParams.page ?? '1', 10);
  const offset = (page - 1) * PAGE_SIZE;

  const filter: Record<string, unknown> = { visibility: 'PUBLISHED' };
  if (searchParams.search) filter['search'] = searchParams.search;
  if (searchParams.category) filter['category'] = searchParams.category;
  if (searchParams.dateFrom) filter['dateFrom'] = searchParams.dateFrom;
  if (searchParams.dateTo) filter['dateTo'] = searchParams.dateTo;

  const { data, loading, error } = useQuery(EVENTS_QUERY, {
    variables: {
      filter,
      pagination: { limit: PAGE_SIZE, offset },
    },
  });

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 rounded-lg bg-background-card animate-pulse border border-border" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-foreground-secondary">Failed to load events. Please try again.</p>
      </div>
    );
  }

  const events = data?.events?.items ?? [];
  const total = data?.events?.total ?? 0;
  const hasNext = data?.events?.hasNextPage ?? false;
  const hasPrev = data?.events?.hasPreviousPage ?? false;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const goToPage = (newPage: number) => {
    const newParams = new URLSearchParams(params.toString());
    newParams.set('page', String(newPage));
    router.push(`/events?${newParams.toString()}`);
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
      <p className="text-sm text-foreground-secondary">
        {total} event{total !== 1 ? 's' : ''} found
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {events.map((event: {
          id: string;
          title: string;
          description?: string | null;
          category?: string | null;
          startDate: string;
          endDate: string;
          company: { id: string; name: string };
          venue?: { id: string; name: string; address: string } | null;
        }) => (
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
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToPage(page - 1)}
            disabled={!hasPrev}
          >
            Previous
          </Button>
          <span className="text-sm text-foreground-secondary">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToPage(page + 1)}
            disabled={!hasNext}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
