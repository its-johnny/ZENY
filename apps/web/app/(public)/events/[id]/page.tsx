import { Suspense } from 'react';
import { EventDetail, EventDetailSkeleton } from '@/components/features/events/event-detail';

interface EventDetailPageProps {
  params: { id: string };
}

export default function EventDetailPage({ params }: EventDetailPageProps) {
  return (
    <div id="main-content" className="container mx-auto px-4 sm:px-6 py-8 max-w-5xl">
      <Suspense fallback={<EventDetailSkeleton />}>
        <EventDetail id={params.id} />
      </Suspense>
    </div>
  );
}
