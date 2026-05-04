import { Suspense } from 'react';
import { EventDetail } from '@/components/features/events/event-detail';

interface EventDetailPageProps {
  params: { id: string };
}

export default function EventDetailPage({ params }: EventDetailPageProps) {
  return (
    <div id="main-content" className="container mx-auto px-6 py-8 max-w-4xl">
      <Suspense fallback={<EventDetailSkeleton />}>
        <EventDetail id={params.id} />
      </Suspense>
    </div>
  );
}

function EventDetailSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-8 w-2/3 bg-background-card rounded" />
      <div className="h-4 w-1/3 bg-background-card rounded" />
      <div className="h-32 bg-background-card rounded" />
    </div>
  );
}