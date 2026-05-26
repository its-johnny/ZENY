import { Suspense, use } from 'react';
import type { Metadata } from 'next';
import { normalizeGraphqlUrl } from '@zeny/api-client';
import { EventDetail, EventDetailSkeleton } from '@/components/features/events/event-detail';

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

// Normalise so we never end up with `/graphql/graphql` when NEXT_PUBLIC_API_URL
// already includes the `/graphql` suffix (as in .env.example).
const GRAPHQL_URL = normalizeGraphqlUrl(process.env.NEXT_PUBLIC_API_URL);

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://zeny.app';

async function fetchEvent(id: string) {
  try {
    const res = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `query Event($id: ID!) {
          event(id: $id) {
            id
            title
            description
            category
            startDate
            company { name logoUrl }
            venue { name }
          }
        }`,
        variables: { id },
      }),
      next: { revalidate: 60 },
    });
    const json = await res.json();
    return json?.data?.event ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const event = await fetchEvent(id);

  if (!event) {
    return { title: 'Event Not Found — ZENY' };
  }

  const title = `${event.title} — ZENY`;
  const description =
    event.description?.slice(0, 160) ??
    `${event.title} by ${event.company.name}`;
  const url = `${SITE_URL}/events/${event.id}`;
  const image = event.company.logoUrl ?? `${SITE_URL}/og-default.png`;

  return {
    title,
    description,
    openGraph: {
      title: event.title,
      description,
      url,
      type: 'website',
      images: [{ url: image, alt: event.title }],
      siteName: 'ZENY',
    },
    twitter: {
      card: 'summary_large_image',
      title: event.title,
      description,
      images: [image],
    },
  };
}

export default function EventDetailPage({ params }: EventDetailPageProps) {
  const { id } = use(params);

  return (
    <div id="main-content" className="container mx-auto px-4 sm:px-6 py-8 max-w-5xl">
      <Suspense fallback={<EventDetailSkeleton />}>
        <EventDetail id={id} />
      </Suspense>
    </div>
  );
}
