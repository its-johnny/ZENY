import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@zeny/ui';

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
  return (
    <Link href={`/events/${id}`} className="block hover:opacity-90 transition-opacity">
      <Card className="h-full bg-background-card border-border hover:border-primary transition-colors">
        <CardHeader>
          {category && (
            <span className="text-xs font-medium uppercase tracking-wide text-primary">
              {category}
            </span>
          )}
          <CardTitle className="text-lg text-foreground line-clamp-2">{title}</CardTitle>
          <CardDescription className="text-foreground-secondary">
            {companyName}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {description && (
            <p className="text-sm text-foreground-secondary line-clamp-3">{description}</p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-1 text-xs text-foreground-secondary">
          <span>
            {formatDate(startDate)} — {formatDate(endDate)}
          </span>
          {venueName && (
            <span>
              {venueName}
              {venueAddress ? `, ${venueAddress}` : ''}
            </span>
          )}
        </CardFooter>
      </Card>
    </Link>
  );
}
