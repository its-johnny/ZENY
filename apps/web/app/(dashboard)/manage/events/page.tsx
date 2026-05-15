'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CURRENT_USER_QUERY, EVENTS_QUERY } from '@zeny/api-client';
import { Button, Card, CardContent } from '@zeny/ui';
import { EventVisibilityBadge } from '@/components/features/events/event-visibility-badge';

interface CompanyRole {
  role: string;
  company: { id: string; name: string };
}

interface Event {
  id: string;
  title: string;
  category: string | null;
  startDate: string;
  endDate: string;
  visibility: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  venue: { id: string; name: string; address: string } | null;
}

export default function DashboardEventsPage() {
  const t = useTranslations('events');
  const tVenues = useTranslations('venues');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');

  const { data: userData, loading: userLoading } = useQuery<{
    currentUser: { companyRoles: CompanyRole[] };
  }>(CURRENT_USER_QUERY);

  const companies = userData?.currentUser?.companyRoles ?? [];
  const activeCompanyId = selectedCompanyId || companies[0]?.company?.id || '';

  const { data: eventsData, loading: eventsLoading } = useQuery<{
    events: { edges: Array<{ node: Event; cursor: string }> };
  }>(EVENTS_QUERY, {
    variables: { filter: { companyId: activeCompanyId }, first: 50 },
    skip: !activeCompanyId,
  });

  const events = eventsData?.events?.edges?.map((edge: { node: Event; cursor: string }) => edge.node) ?? [];

  if (userLoading) {
    return (
      <div className="space-y-4" aria-live="polite" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-12 w-64 animate-pulse rounded bg-muted" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (companies.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <Card className="bg-background-card border-border">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-foreground-secondary">
              {t('needCompanyForEvents')}
            </p>
            <Button asChild className="mt-4">
              <Link href="/companies/new">{t('createEvent')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {t('manageEvents')}
          </p>
        </div>
        {activeCompanyId && (
          <Button asChild>
            <Link href={`/manage/events/new?companyId=${activeCompanyId}`}>{t('newEvent')}</Link>
          </Button>
        )}
      </div>

      {companies.length > 1 && (
        <div>
          <label
            htmlFor="company-select"
            className="block text-sm font-medium text-foreground mb-1"
          >
            {tVenues('company')}
          </label>
          <select
            id="company-select"
            aria-label={tVenues('company')}
            value={activeCompanyId}
            onChange={(e) => setSelectedCompanyId(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {companies.map(({ company }: CompanyRole) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {eventsLoading ? (
        <div className="space-y-2" aria-live="polite" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <Card className="bg-background-card border-border">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-foreground-secondary">{t('noEventsYet')}</p>
            <Button asChild className="mt-4">
              <Link href={`/manage/events/new?companyId=${activeCompanyId}`}>
                {t('createFirstEvent')}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2" aria-live="polite">
          {events.map((event: Event) => (
            <Link key={event.id} href={`/manage/events/${event.id}`}>
              <Card className="bg-background-card border-border transition-colors hover:border-primary/50 cursor-pointer">
                <CardContent className="flex items-center justify-between py-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{event.title}</p>
                    <p className="text-xs text-foreground-secondary mt-0.5">
                      {event.venue?.name ?? t('noVenue')} ·{' '}
                      {new Date(event.startDate).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                      {event.category && ` · ${event.category}`}
                    </p>
                  </div>
                  <EventVisibilityBadge visibility={event.visibility} />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
