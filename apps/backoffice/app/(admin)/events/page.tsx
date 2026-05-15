'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { SEARCH_EVENTS_QUERY } from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';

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
  const t = useTranslations('events');

  const { data, loading } = useQuery<{
    searchEvents: { edges: EventEdge[] };
  }>(SEARCH_EVENTS_QUERY, {
    variables: { search, first: 50 },
  });

  const events = data?.searchEvents?.edges?.map((e: EventEdge) => e.node) ?? [];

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
        <ul className="space-y-2">
          {events.map((event: EventNode) => (
            <li
              key={event.id}
              className="flex items-center justify-between rounded-lg border border-border bg-background-card px-4 py-3"
            >
              <div>
                <p className="font-medium text-foreground">{event.title}</p>
                <p className="text-xs text-foreground-secondary">
                  {new Date(event.startDate).toLocaleDateString()}
                </p>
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
      )}
    </div>
  );
}
