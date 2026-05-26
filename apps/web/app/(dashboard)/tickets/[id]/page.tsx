import TicketDetailClient from './ticket-detail-client';

interface TicketDetailPageProps {
  params: { id: string };
}

export default function TicketDetailPage({ params }: TicketDetailPageProps) {
  return <TicketDetailClient ticketId={params.id} />;
}
