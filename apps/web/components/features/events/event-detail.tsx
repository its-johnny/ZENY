'use client';

import { useQuery } from '@apollo/client';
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
  const { data, loading, error } = useQuery(EVENT_QUERY, {
    variables: { id },
  });

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-2/3 bg-background-card rounded" />
        <div className="h-4 w-1/3 bg-background-card rounded" />
        <div className="h-32 bg-background-card rounded" />
      </div>
    );
  }

  if (error || !data?.event) {
    return (
      <div className="text-center py-12">
        <p className="text-foreground-secondary mb-4">Event not found.</p>
        <Button variant="outline" asChild>
          <Link href="/events">Back to Events</Link>
        </Button>
      </div>
    );
  }

  const event = data.event;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/events" className="flex items-center gap-2 text-foreground-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </Button>

      <div>
        {event.category && (
          <span className="text-xs font-medium uppercase tracking-wide text-primary">
            {event.category}
          </span>
        )}
        <h1 className="text-3xl font-bold text-foreground mt-1">{event.title}</h1>
        <p className="text-foreground-secondary mt-1">by {event.company.name}</p>
      </div>

      {event.tags && event.tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {event.tags.map((tag: string) => (
            <span
              key={tag}
              className="px-2 py-1 text-xs rounded-full bg-background-surface text-foreground-secondary border border-border"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-background-card rounded-lg border border-border">
        <div className="flex items-start gap-3">
          <Calendar className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground">Start</p>
            <p className="text-sm text-foreground-secondary">{formatDate(event.startDate)}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Calendar className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground">End</p>
            <p className="text-sm text-foreground-secondary">{formatDate(event.endDate)}</p>
          </div>
        </div>
        {event.venue && (
          <>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">{event.venue.name}</p>
                <p className="text-sm text-foreground-secondary">{event.venue.address}</p>
              </div>
            </div>
            {event.venue.capacity && (
              <div className="flex items-start gap-3">
                <Users className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Capacity</p>
                  <p className="text-sm text-foreground-secondary">
                    {event.venue.capacity.toLocaleString()} people
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {event.description && (
        <div>
          <h2 className="text-xl font-semibold text-foreground mb-3">About this event</h2>
          <p className="text-foreground-secondary whitespace-pre-wrap">{event.description}</p>
        </div>
      )}
    </div>
  );
}
