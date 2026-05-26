import Link from 'next/link';
import { fromRelayId } from '@/lib/utils/relay-id';
import { Calendar, MapPin, Building2 } from 'lucide-react';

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
  return new Date(dateStr).toLocaleDateString('es-ES', {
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
      className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet rounded-2xl h-full"
      aria-label={`${title} by ${companyName}, ${dateRange}${venueText ? `, en ${venueText}` : ''}`}
    >
      <div className="h-full glass-panel rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 group-hover:scale-[1.02] group-hover:border-neon-magenta/50 group-hover:shadow-[0_0_30px_rgba(192,38,211,0.25)] relative overflow-hidden liquid-highlight">
        {/* Neon accent top blur */}
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-neon-cyan/5 blur-2xl group-hover:bg-neon-cyan/20 transition-all duration-300 pointer-events-none" />
        
        <div>
          {/* Header row */}
          <div className="flex items-center justify-between mb-4">
            {category ? (
              <span className="text-[10px] font-extrabold tracking-wider uppercase bg-gradient-to-r from-neon-violet to-neon-magenta text-transparent bg-clip-text px-2.5 py-0.5 border border-neon-violet/30 rounded-full bg-neon-violet/5">
                {category}
              </span>
            ) : <div />}
            
            <div className="flex items-center gap-1.5 text-xs text-foreground-secondary/80 font-medium">
              <Building2 className="h-3.5 w-3.5 text-neon-cyan" />
              <span className="truncate max-w-[120px]">{companyName}</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-neon-cyan transition-colors duration-300 line-clamp-2">
            {title}
          </h3>

          {/* Description */}
          {description && (
            <p className="text-sm text-foreground-secondary/90 line-clamp-3 mb-6 font-light leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {/* Footer info */}
        <div className="pt-4 border-t border-glass-border flex flex-col gap-2.5 text-xs text-foreground-secondary/80 mt-auto">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-neon-violet flex-shrink-0" />
            <span className="font-medium">{dateRange}</span>
          </div>
          {venueText && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-neon-magenta flex-shrink-0" />
              <span className="truncate">{venueName}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
