import EventDetailClient from './event-detail-client';

interface EventDetailPageProps {
  params: { id: string };
}

export default function EventDetailPage({ params }: EventDetailPageProps) {
  return <EventDetailClient eventId={params.id} />;
}
