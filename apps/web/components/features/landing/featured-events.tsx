'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@apollo/client/react';
import { EVENTS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { ArrowRight, Flame } from 'lucide-react';
import { motion } from 'framer-motion';
import { EventCard } from '../events/event-card';
import { EventCardSkeletonGrid } from '../events/event-card-skeleton';

function subscribeToReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function useReducedMotionPreference() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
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

export function FeaturedEvents() {
  const t = useTranslations('home');
  const tEvents = useTranslations('events');
  const reducedMotion = useReducedMotionPreference();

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
    <section className="relative px-4 py-24" aria-labelledby="featured-events-heading">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-1/4 right-1/3 h-72 w-72 rounded-full bg-magenta/10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 glass-panel border border-glass-border text-[11px] font-semibold tracking-widest uppercase text-foreground-secondary">
              <Flame className="h-3.5 w-3.5 text-magenta" aria-hidden />
              Lo que está pasando
            </div>
            <h2
              id="featured-events-heading"
              className="text-3xl sm:text-5xl font-bold text-foreground tracking-tight"
            >
              <span className="bg-gradient-to-r from-foreground via-foreground to-foreground-secondary bg-clip-text text-transparent">
                {t('featuredEvents')}
              </span>
            </h2>
          </div>
          <Button
            asChild
            variant="ghost"
            className="gap-2 rounded-full px-5 self-start sm:self-auto liquid-glass border border-glass-border hover:border-neon-violet/60"
          >
            <Link href="/events">
              {t('viewAll')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            role="status"
            aria-label={tEvents('loadingEvents')}
            aria-busy="true"
          >
            <EventCardSkeletonGrid count={6} />
          </div>
        ) : events.length > 0 ? (
          <ul
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 list-none p-0"
            aria-label={t('featuredEvents')}
          >
            {events.map((event: EventNode, index: number) => {
              const card = (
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
              );
              if (reducedMotion) {
                return <li key={event.id}>{card}</li>;
              }
              return (
                <motion.li
                  key={event.id}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.55,
                    delay: Math.min(index * 0.06, 0.35),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  {card}
                </motion.li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
