'use client';

import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { EVENT_QUERY, EVENTS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { fromRelayId } from '@/lib/utils/relay-id';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Share2,
  Copy,
  Check,
  Tag,
  Ticket,
  Building2
} from 'lucide-react';

interface EventDetailProps {
  id: string;
}

/* ─── Helpers ─── */

function formatDate(dateStr: string): string {
  const locale = typeof navigator !== 'undefined' ? navigator.language : 'es-ES';
  return new Date(dateStr).toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(dateStr: string): string {
  const locale = typeof navigator !== 'undefined' ? navigator.language : 'es-ES';
  return new Date(dateStr).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  });
}

/* ─── Loading Skeleton ─── */

export function EventDetailSkeleton({ label }: { label?: string }) {
  return (
    <div
      className="animate-pulse space-y-8"
      role="status"
      aria-label={label ?? 'Cargando'}
    >
      {/* Hero skeleton */}
      <div className="h-64 md:h-80 glass-panel rounded-2xl mb-8" aria-hidden="true" />
      {/* Info cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="h-24 glass-panel rounded-xl" aria-hidden="true" />
        <div className="h-24 glass-panel rounded-xl" aria-hidden="true" />
        <div className="h-24 glass-panel rounded-xl" aria-hidden="true" />
      </div>
      {/* Description skeleton */}
      <div className="space-y-3">
        <div className="h-6 w-1/3 bg-foreground/10 rounded" aria-hidden="true" />
        <div className="h-4 w-full bg-foreground/5 rounded" aria-hidden="true" />
        <div className="h-4 w-5/6 bg-foreground/5 rounded" aria-hidden="true" />
        <div className="h-4 w-2/3 bg-foreground/5 rounded" aria-hidden="true" />
      </div>
    </div>
  );
}

/* ─── Share Button ─── */

function ShareButton({ title, text }: { title: string; text: string }) {
  const t = useTranslations('events');
  const [copied, setCopied] = useState(false);

  const handleShare = useCallback(async () => {
    const url = window.location.href;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // User cancelled or share failed
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  }, [title, text]);

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleShare}
      className="rounded-full glass-panel border-glass-border text-foreground hover:border-neon-violet/50 hover:bg-neon-violet/10 font-bold transition-all duration-300 gap-2"
      aria-label={t('shareEvent')}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-neon-cyan" aria-hidden="true" />
          <span>{t('linkCopied')}</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4 text-neon-magenta" aria-hidden="true" />
          <span>{t('share')}</span>
        </>
      )}
    </Button>
  );
}

/* ─── Copy Link Button ─── */

function CopyLinkButton() {
  const t = useTranslations('events');
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  }, []);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      className="rounded-full glass-panel border-glass-border hover:border-neon-cyan/50 text-foreground font-bold transition-all duration-300 gap-2"
      aria-label={t('copyLink')}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-neon-cyan" aria-hidden="true" />
          <span>{t('linkCopied')}</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4 text-neon-cyan" aria-hidden="true" />
          <span>{t('copyLink')}</span>
        </>
      )}
    </Button>
  );
}

/* ─── Related Events ─── */

function RelatedEvents({
  category,
  excludeId,
}: {
  category: string;
  excludeId: string;
}) {
  const t = useTranslations('events');

  const { data } = useQuery<any>(EVENTS_QUERY, {
    variables: {
      filter: { category, visibility: 'PUBLISHED' },
      first: 4,
    },
  });

  const events =
    data?.events?.edges
      ?.map((edge: { node: Record<string, unknown> }) => edge.node)
      .filter((e: { id: string }) => e.id !== excludeId)
      .slice(0, 3) ?? [];

  if (events.length === 0) return null;

  return (
    <section aria-labelledby="related-events-heading" className="mt-14 space-y-6">
      <h2
        id="related-events-heading"
        className="text-2xl font-bold text-foreground flex items-center gap-2"
      >
        <Ticket className="h-5 w-5 text-neon-cyan" />
        <span>{t('relatedEvents')}</span>
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map(
          (event: {
            id: string;
            title: string;
            startDate: string;
            category?: string;
            companyName?: string;
            venue?: { name: string } | null;
          }) => (
            <Link
              key={event.id}
              href={`/events/${fromRelayId(event.id)}`}
              className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet h-full"
            >
              <div className="h-full glass-panel p-5 flex flex-col justify-between transition-all duration-300 group-hover:scale-[1.02] group-hover:border-neon-magenta/50 group-hover:shadow-[0_0_20px_rgba(192,38,211,0.2)]">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    {event.category && (
                      <span className="text-[9px] font-extrabold tracking-wider uppercase bg-gradient-to-r from-neon-violet to-neon-magenta text-transparent bg-clip-text px-2 py-0.5 border border-neon-violet/30 rounded-full bg-neon-violet/5">
                        {event.category}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-foreground group-hover:text-neon-cyan transition-colors line-clamp-2">
                    {event.title}
                  </h3>
                </div>
                <div className="pt-4 border-t border-glass-border flex flex-col gap-2 mt-4 text-xs text-foreground-secondary/80">
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-neon-violet" aria-hidden="true" />
                    {formatShortDate(event.startDate)}
                  </p>
                  {event.venue && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-neon-magenta" aria-hidden="true" />
                      <span className="truncate">{event.venue.name}</span>
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ),
        )}
      </div>
    </section>
  );
}

/* ─── Main Component ─── */

export function EventDetail({ id }: EventDetailProps) {
  const t = useTranslations('events');

  const { data, loading, error } = useQuery<any>(EVENT_QUERY, {
    variables: { id },
  });

  if (loading) {
    return <EventDetailSkeleton label={t('loadingEventDetails')} />;
  }

  if (error || !data?.event) {
    return (
      <div className="glass-panel rounded-2xl p-12 text-center max-w-xl mx-auto space-y-6" role="alert">
        <p className="text-foreground-secondary text-lg font-light">{t('eventNotFound')}</p>
        <Button variant="outline" asChild className="rounded-full border-glass-border text-foreground">
          <Link href="/events">{t('backToEvents')}</Link>
        </Button>
      </div>
    );
  }

  const event = data.event;

  return (
    <article aria-labelledby="event-title" className="space-y-8 relative">
      
      {/* Back navigation */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild className="rounded-full text-foreground/80 hover:text-foreground hover:bg-foreground/5">
          <Link href="/events" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4 text-neon-cyan" aria-hidden="true" />
            {t('backToEvents')}
          </Link>
        </Button>
      </div>

      {/* ─── Hero Banner with Glassmorphism ─── */}
      <div className="relative rounded-2xl overflow-hidden glass-panel border border-glass-border p-8 md:p-12 relative overflow-hidden liquid-highlight">
        {/* Soft glowing ambient backgrounds */}
        <div className="absolute top-0 right-0 w-[40%] h-[40%] rounded-full bg-neon-violet/10 blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[30%] h-[30%] rounded-full bg-neon-cyan/5 blur-[60px] pointer-events-none" />

        <div className="relative space-y-6 max-w-4xl">
          {event.category && (
            <span className="inline-block px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest rounded-full bg-gradient-to-r from-neon-violet to-neon-magenta text-white border border-neon-magenta/30 shadow-[0_0_10px_rgba(192,38,211,0.15)]">
              {event.category}
            </span>
          )}

          <h1
            id="event-title"
            className="text-4xl md:text-5xl lg:text-6xl font-black text-foreground leading-tight"
          >
            {event.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-foreground-secondary/90 pt-2 border-t border-glass-border/40">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Building2 className="h-4 w-4 text-neon-cyan" />
              <span>{t('by', { company: event.company.name })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Action Bar (Desktop/Tablet) ─── */}
      <div className="hidden md:flex flex-wrap items-center gap-4 p-4 glass-panel border border-glass-border rounded-xl">
        <Button asChild size="lg" className="rounded-full bg-gradient-to-r from-neon-violet to-neon-magenta text-white font-bold px-8 hover:shadow-[0_0_20px_rgba(192,38,211,0.3)] hover:scale-[1.02] transition-all duration-300 border-0">
          <Link href={`/events/${fromRelayId(id)}/purchase`} className="flex items-center gap-2">
            <Ticket className="h-5 w-5" />
            <span>{t('buyTickets')}</span>
          </Link>
        </Button>
        <ShareButton title={event.title} text={event.description ?? event.title} />
        <CopyLinkButton />
      </div>

      {/* ─── Two Column Layout: Info Panels ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Details Area */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Description section */}
          {event.description && (
            <section aria-labelledby="event-about" className="glass-panel p-6 md:p-8 rounded-2xl border border-glass-border space-y-4">
              <h2
                id="event-about"
                className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2 border-b border-glass-border/50 pb-3"
              >
                <span>{t('aboutThisEvent')}</span>
              </h2>
              <div className="prose prose-invert max-w-none">
                <p className="text-foreground-secondary/95 text-base whitespace-pre-wrap leading-relaxed font-light">
                  {event.description}
                </p>
              </div>
            </section>
          )}

          {/* Tags list */}
          {event.tags && event.tags.length > 0 && (
            <div className="glass-panel p-5 rounded-2xl border border-glass-border">
              <h3 className="text-sm font-semibold text-foreground/90 mb-3 uppercase tracking-wider">Etiquetas</h3>
              <ul className="flex flex-wrap gap-2 list-none p-0" aria-label={t('eventTags')}>
                {event.tags.map((tag: string) => (
                  <li
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs rounded-full bg-foreground/[0.02] text-foreground-secondary border border-glass-border hover:border-neon-cyan/40 hover:text-foreground transition-all duration-200"
                  >
                    <Tag className="h-3.5 w-3.5 text-neon-cyan" aria-hidden="true" />
                    <span>{tag}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sidebar Info Panels */}
        <div className="space-y-6">
          
          {/* Date card */}
          <div className="glass-panel p-6 rounded-2xl border border-glass-border space-y-4">
            <div className="flex items-center gap-3 border-b border-glass-border/40 pb-3">
              <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-neon-violet/10 border border-neon-violet/20">
                <Calendar className="h-5 w-5 text-neon-violet" aria-hidden="true" />
              </div>
              <span className="text-base font-bold text-foreground">{t('date')}</span>
            </div>
            <dl className="space-y-4">
              <div>
                <dt className="text-xs text-foreground-secondary/70 uppercase tracking-widest font-bold mb-1">
                  {t('start')}
                </dt>
                <dd className="text-sm text-foreground font-medium">
                  {formatDate(event.startDate)}
                </dd>
              </div>
              <div className="pt-3 border-t border-glass-border/40">
                <dt className="text-xs text-foreground-secondary/70 uppercase tracking-widest font-bold mb-1">
                  {t('end')}
                </dt>
                <dd className="text-sm text-foreground font-medium">
                  {formatDate(event.endDate)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Venue card */}
          <div className="glass-panel p-6 rounded-2xl border border-glass-border space-y-4">
            <div className="flex items-center gap-3 border-b border-glass-border/40 pb-3">
              <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-neon-magenta/10 border border-neon-magenta/20">
                <MapPin className="h-5 w-5 text-neon-magenta" aria-hidden="true" />
              </div>
              <span className="text-base font-bold text-foreground">{t('venue')}</span>
            </div>
            {event.venue ? (
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">{event.venue.name}</p>
                <p className="text-sm text-foreground-secondary/80 font-light mt-1">
                  {event.venue.address}
                </p>
              </div>
            ) : (
              <p className="text-sm text-foreground-secondary/70 italic">{t('noVenue')}</p>
            )}
          </div>

          {/* Capacity card */}
          <div className="glass-panel p-6 rounded-2xl border border-glass-border space-y-4">
            <div className="flex items-center gap-3 border-b border-glass-border/40 pb-3">
              <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-neon-cyan/10 border border-neon-cyan/20">
                <Users className="h-5 w-5 text-neon-cyan" aria-hidden="true" />
              </div>
              <span className="text-base font-bold text-foreground">{t('capacity')}</span>
            </div>
            {event.venue?.capacity ? (
              <p className="text-3xl font-extrabold text-foreground">
                {event.venue.capacity.toLocaleString()}
                <span className="text-xs font-medium text-foreground-secondary/70 ml-1.5 uppercase tracking-wider">
                  {t('capacityPeople', { count: '' }).trim()}
                </span>
              </p>
            ) : (
              <p className="text-sm text-foreground-secondary/70 italic">—</p>
            )}
          </div>

        </div>
      </div>

      {/* ─── Related Events ─── */}
      {event.category && (
        <RelatedEvents category={event.category} excludeId={id} />
      )}

      {/* ─── STICKY BUY BUTTON FOOTER FOR MOBILE (WCAG 2.1 & UX premium) ─── */}
      <div className="md:hidden sticky bottom-0 left-0 right-0 z-40 p-4 border-t border-glass-border glass-panel backdrop-blur-xl -mx-4 -mb-8 flex items-center justify-between shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col text-left">
          <span className="text-[10px] text-foreground-secondary uppercase tracking-widest font-bold">Fecha</span>
          <span className="text-xs text-foreground font-bold truncate max-w-[130px]">
            {formatShortDate(event.startDate)}
          </span>
        </div>
        <Button asChild size="default" className="rounded-full bg-gradient-to-r from-neon-violet to-neon-magenta text-white font-extrabold px-6 shadow-[0_0_15px_rgba(192,38,211,0.3)] active:scale-95 transition-all duration-150 border-0">
          <Link href={`/events/${fromRelayId(id)}/purchase`} className="flex items-center gap-1.5">
            <Ticket className="h-4 w-4" />
            <span>{t('buyTickets')}</span>
          </Link>
        </Button>
      </div>

    </article>
  );
}
