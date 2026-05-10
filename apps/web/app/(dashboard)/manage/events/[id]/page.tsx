'use client';

import Link from 'next/link';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  EVENT_QUERY,
  PUBLISH_EVENT_MUTATION,
  ARCHIVE_EVENT_MUTATION,
} from '@zeny/api-client';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';
import { EventForm } from '@/components/features/events/event-form';
import { EventVisibilityBadge } from '@/components/features/events/event-visibility-badge';

type EventVisibility = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface EventDetail {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[];
  startDate: string;
  endDate: string;
  visibility: EventVisibility;
  company: { id: string; name: string };
  venue: { id: string; name: string; address: string };
}

interface EventDetailPageProps {
  params: { id: string };
}

const visibilityActions: Partial<Record<EventVisibility, { label: string; next: EventVisibility }>> = {
  DRAFT: { label: 'Publish', next: 'PUBLISHED' },
  PUBLISHED: { label: 'Archive', next: 'ARCHIVED' },
};

export default function EventDetailPage({ params }: EventDetailPageProps) {
  const { id } = params;

  const { data, loading, error } = useQuery<{ event: EventDetail }>(EVENT_QUERY, {
    variables: { id },
  });

  const [publishEvent, { loading: publishing }] = useMutation(PUBLISH_EVENT_MUTATION, {
    refetchQueries: [{ query: EVENT_QUERY, variables: { id } }],
  });

  const [archiveEvent, { loading: archiving }] = useMutation(ARCHIVE_EVENT_MUTATION, {
    refetchQueries: [{ query: EVENT_QUERY, variables: { id } }],
  });

  if (loading) {
    return (
      <div className="max-w-2xl space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-32 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (error || !data?.event) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive">
          Could not load event. It may not exist or you may not have access.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/manage/events">Back to Events</Link>
        </Button>
      </div>
    );
  }

  const event: EventDetail = data.event;
  const action = visibilityActions[event.visibility];
  const actioning = publishing || archiving;

  const handleVisibilityAction = () => {
    if (event.visibility === 'DRAFT') {
      publishEvent({ variables: { id } });
    } else if (event.visibility === 'PUBLISHED') {
      archiveEvent({ variables: { id } });
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">{event.title}</h1>
            <EventVisibilityBadge visibility={event.visibility} />
          </div>
          <p className="mt-1 text-sm text-foreground-secondary">
            {event.company.name}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action && (
            <Button
              variant={event.visibility === 'PUBLISHED' ? 'outline' : 'default'}
              size="sm"
              disabled={actioning}
              onClick={handleVisibilityAction}
            >
              {actioning ? 'Saving…' : action.label}
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href="/manage/events">All Events</Link>
          </Button>
        </div>
      </div>

      {event.visibility === 'ARCHIVED' && (
        <div className="rounded-md border border-border bg-muted/40 px-4 py-3">
          <p className="text-sm text-foreground-secondary">
            This event is archived and no longer visible to the public. Editing is still
            possible but the event cannot be re-published.
          </p>
        </div>
      )}

      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Event Details</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm
            companyId={event.company.id}
            event={event}
          />
        </CardContent>
      </Card>
    </div>
  );
}
