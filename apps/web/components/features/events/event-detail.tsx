'use client';

import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { EVENT_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import Link from 'next/link';
import { ArrowLeft, Calendar, MapPin, Users } from 'lucide-react';

interface EventDetailProps {
  id: string;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EventDetail({ id }: EventDetailProps) {
  const t = useTranslations('events');

  const { data, loading, error } = useQuery(EVENT_QUERY, {
    variables: { id },
  });

  if (loading) {
    return (
      <div
        className="space-y-4 animate-pulse"
        role="status"
        aria-label={t('loadingEventDetails')}
      >
        <div className="h-8 w-2/3 bg-background-card rounded" aria-hidden="true" />
        <div className="h-4 w-1/3 bg-background-card rounded" aria-hidden="true" />
        <div className="h-32 bg-background-card rounded" aria-hidden="true" />
      </div>
    );
  }

  if (error || !data?.event) {
    return (
      <div className="text-center py-12" role="alert">
        <p className="text-foreground-secondary mb-4">{t('eventNotFound')}</p>
        <Button variant="outline" asChild>
          <Link href="/events">{t('backToEvents')}</Link>
        </Button>
      </div>
    );
  }

  const event = data.event;

  return (
    /* article is the correct landmark for self-contained content (43.1) */
    <article className="space-y-6" aria-labelledby="event-title">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/events" className="flex items-center gap-2 text-foreground-secondary">
          {/* Icon is decorative — link text provides the label (43.2) */}
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('backToEvents')}
        </Link>
      </Button>

      <header>
        {event.category && (
          <span className="text-xs font-medium uppercase tracking-wide text-primary">
            {event.category}
          </span>
        )}
        <h1 id="event-title" className="text-3xl font-bold text-foreground mt-1">
          {event.title}
        </h1>
        <p className="text-foreground-secondary mt-1">{t('by', { company: event.company.name })}</p>
      </header>

      {event.tags && event.tags.length > 0 && (
        /* Semantic list with accessible label (43.2) */
        <ul className="flex flex-wrap gap-2 list-none p-0" aria-label={t('eventTags')}>
          {event.tags.map((tag: string) => (
            <li
              key={tag}
              className="px-2 py-1 text-xs rounded-full bg-background-surface text-foreground-secondary border border-border"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}

      {/* dl for key/value event details (43.1) */}
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-background-card rounded-lg border border-border">
        <div className="flex items-start gap-3">
          <Calendar className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <dt className="text-sm font-medium text-foreground">{t('start')}</dt>
            <dd className="text-sm text-foreground-secondary">{formatDate(event.startDate)}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Calendar className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <dt className="text-sm font-medium text-foreground">{t('end')}</dt>
            <dd className="text-sm text-foreground-secondary">{formatDate(event.endDate)}</dd>
          </div>
        </div>
        {event.venue && (
          <>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-sm font-medium text-foreground">{event.venue.name}</dt>
                <dd className="text-sm text-foreground-secondary">{event.venue.address}</dd>
              </div>
            </div>
            {event.venue.capacity && (
              <div className="flex items-start gap-3">
                <Users className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-sm font-medium text-foreground">{t('capacity')}</dt>
                  <dd className="text-sm text-foreground-secondary">
                    {t('capacityPeople', { count: event.venue.capacity.toLocaleString() })}
                  </dd>
                </div>
              </div>
            )}
          </>
        )}
      </dl>

      {event.description && (
        <section aria-labelledby="event-about">
          <h2 id="event-about" className="text-xl font-semibold text-foreground mb-3">
            {t('aboutThisEvent')}
          </h2>
          <p className="text-foreground-secondary whitespace-pre-wrap">{event.description}</p>
        </section>
      )}
    </article>
  );
}
