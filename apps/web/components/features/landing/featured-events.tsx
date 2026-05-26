'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@apollo/client/react';
import { EVENTS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { ArrowRight } from 'lucide-react';
import { EventCard } from '../events/event-card';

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

export function FeaturedEvents() {
  const t = useTranslations('home');
  const tEvents = useTranslations('events');

  const { data, loading, error } = useQuery<{ events: EventsConnection }>(
    EVENTS_QUERY,
    {
      variables: {
        filter: { visibility: 'PUBLISHED' },
        first: 6,
      },
      fetchPolicy: 'cache-and-network',
      nextFetchPolicy: 'cache-first',
    },
  );

  if (error) return null;

  const events = data?.events?.edges?.map((edge: EventEdge) => edge.node) ?? [];

  return (
    <section className="px-4 py-20" aria-labelledby="featured-events-heading">
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="flex items-center justify-between mb-8">
          <h2
            id="featured-events-heading"
            className="text-3xl font-bold text-foreground sm:text-4xl"
          >
            {t('featuredEvents')}
          </h2>
          <Button asChild variant="ghost" className="gap-2">
            <Link href="/events">
              {t('viewAll')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {/* Events grid */}
        {loading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            role="status"
            aria-label={tEvents('loadingEvents')}
            aria-busy="true"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[280px] glass-panel rounded-2xl p-6 flex flex-col justify-between animate-pulse border border-glass-border"
                aria-hidden="true"
              >
                <div className="space-y-4">
                  <div className="h-5 w-16 rounded-full bg-foreground/10" />
                  <div className="h-7 w-3/4 rounded-md bg-foreground/10" />
                  <div className="h-4 w-full rounded-md bg-foreground/5" />
                </div>
                <div className="h-4 w-1/2 rounded-md bg-foreground/5" />
              </div>
            ))}
          </div>
        ) : events.length > 0 ? (
          <ul
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 list-none p-0"
            aria-label={t('featuredEvents')}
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
        ) : null}
      </div>
    </section>
  );
}
