import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@zeny/ui';
import { fromRelayId } from '@/lib/utils/relay-id';

interface EventCardProps {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  startDate: string;
  endDate: string;
  companyName: string;
  venueName?: string | null;
  venueAddress?: string | null;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function EventCard({
  id,
  title,
  description,
  category,
  startDate,
  endDate,
  companyName,
  venueName,
  venueAddress,
}: EventCardProps) {
  const dateRange = `${formatDate(startDate)} — ${formatDate(endDate)}`;
  const venueText = venueName
    ? `${venueName}${venueAddress ? `, ${venueAddress}` : ''}`
    : null;

  return (
    <Link
      href={`/events/${fromRelayId(id)}`}
      className="block hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-lg"
      /* Descriptive label for screen readers (43.2) */
      aria-label={`${title} by ${companyName}, ${dateRange}${venueText ? `, at ${venueText}` : ''}`}
    >
      <Card className="h-full bg-background-card border-border hover:border-primary transition-colors">
        <CardHeader>
          {category && (
            /* aria-hidden: covered by the link's aria-label (43.2) */
            <span
              className="text-xs font-medium uppercase tracking-wide text-primary"
              aria-hidden="true"
            >
              {category}
            </span>
          )}
          <CardTitle className="text-lg text-foreground line-clamp-2" aria-hidden="true">
            {title}
          </CardTitle>
          <CardDescription className="text-foreground-secondary" aria-hidden="true">
            {companyName}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {description && (
            <p className="text-sm text-foreground-secondary line-clamp-3" aria-hidden="true">
              {description}
            </p>
          )}
        </CardContent>
        <CardFooter
          className="flex flex-col items-start gap-1 text-xs text-foreground-secondary"
          aria-hidden="true"
        >
          <span>{dateRange}</span>
          {venueText && <span>{venueText}</span>}
        </CardFooter>
      </Card>
    </Link>
  );
}
