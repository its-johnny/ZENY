'use client';

import { Suspense, use } from 'react';
import { useTranslations } from 'next-intl';
import { EventFilters } from '@/components/features/events/event-filters';
import { EventCardSkeletonGrid } from '@/components/features/events/event-card-skeleton';
import { EventsGrid } from '@/components/features/events/events-grid';

interface SearchParamsShape {
  search?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: string;
}

interface EventsPageProps {
  searchParams: Promise<SearchParamsShape>;
}

export default function EventsPage({ searchParams }: EventsPageProps) {
  const t = useTranslations('events');
  const params = use(searchParams);

  return (
    <div className="container mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold text-foreground mb-8">{t('title')}</h1>
      {/* Two-column layout: filters sidebar + results (43.1) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1" aria-label={t('filterEvents')}>
          <Suspense>
            <EventFilters />
          </Suspense>
        </aside>
        {/* aria-live so screen readers announce result changes (43.2) */}
        <section
          className="lg:col-span-3"
          aria-label={t('eventResults')}
          aria-live="polite"
          aria-atomic="false"
        >
          <Suspense fallback={<EventsGridSkeleton />}>
            <EventsGrid searchParams={params} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

function EventsGridSkeleton() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-label="Loading events"
      aria-busy="true"
    >
      <EventCardSkeletonGrid count={6} />
    </div>
  );
}
