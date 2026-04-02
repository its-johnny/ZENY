import { Suspense } from 'react';
import { EventFilters } from '@/components/features/events/event-filters';
import { EventsGrid } from '@/components/features/events/events-grid';

interface EventsPageProps {
  searchParams: {
    search?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  };
}

export default function EventsPage({ searchParams }: EventsPageProps) {
  return (
    <div className="container mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold text-foreground mb-8">Events</h1>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <Suspense>
            <EventFilters />
          </Suspense>
        </aside>
        <main className="lg:col-span-3">
          <Suspense fallback={<EventsGridSkeleton />}>
            <EventsGrid searchParams={searchParams} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function EventsGridSkeleton() {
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
