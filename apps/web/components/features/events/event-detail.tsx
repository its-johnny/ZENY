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
} from 'lucide-react';

interface EventDetailProps {
  id: string;
}

/* ─── Helpers ─── */

function formatDate(dateStr: string): string {
  const locale = typeof navigator !== 'undefined' ? navigator.language : undefined;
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
  const locale = typeof navigator !== 'undefined' ? navigator.language : undefined;
  return new Date(dateStr).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  });
}

/** Category-based gradient for the hero banner */
function getCategoryGradient(category?: string | null): string {
  switch (category?.toLowerCase()) {
    case 'music':
      return 'from-purple-900 via-violet-800 to-fuchsia-900';
    case 'sports':
      return 'from-emerald-900 via-teal-800 to-cyan-900';
    case 'arts':
      return 'from-rose-900 via-pink-800 to-fuchsia-900';
    case 'food':
      return 'from-amber-900 via-orange-800 to-yellow-900';
    case 'technology':
      return 'from-blue-900 via-indigo-800 to-violet-900';
    case 'business':
      return 'from-slate-900 via-gray-800 to-zinc-900';
    default:
      return 'from-[#7B2FBE] via-[#C026D3] to-[#E040FB]';
  }
}

/* ─── Loading Skeleton ─── */

export function EventDetailSkeleton({ label }: { label?: string }) {
  return (
    <div
      className="animate-pulse"
      role="status"
      aria-label={label ?? 'Loading'}
    >
      {/* Hero skeleton */}
      <div className="h-64 md:h-80 bg-background-card rounded-2xl mb-8" aria-hidden="true" />
      {/* Info cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="h-24 bg-background-card rounded-xl" aria-hidden="true" />
        <div className="h-24 bg-background-card rounded-xl" aria-hidden="true" />
        <div className="h-24 bg-background-card rounded-xl" aria-hidden="true" />
      </div>
      {/* Description skeleton */}
      <div className="space-y-3">
        <div className="h-6 w-1/3 bg-background-card rounded" aria-hidden="true" />
        <div className="h-4 w-full bg-background-card rounded" aria-hidden="true" />
        <div className="h-4 w-5/6 bg-background-card rounded" aria-hidden="true" />
        <div className="h-4 w-2/3 bg-background-card rounded" aria-hidden="true" />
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
        // User cancelled or share failed — fall through to clipboard
      }
    }

    // Clipboard fallback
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
      className="gap-2"
      aria-label={t('shareEvent')}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{t('linkCopied')}</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" aria-hidden="true" />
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
      className="gap-2"
      aria-label={t('copyLink')}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{t('linkCopied')}</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4" aria-hidden="true" />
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
    <section aria-labelledby="related-events-heading" className="mt-12">
      <h2
        id="related-events-heading"
        className="text-xl font-semibold text-foreground mb-6"
      >
        {t('relatedEvents')}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map(
          (event: {
            id: string;
            title: string;
            startDate: string;
            category?: string;
            venue?: { name: string } | null;
          }) => (
            <Link
              key={event.id}
              href={`/events/${fromRelayId(event.id)}`}
              className="group block rounded-xl border border-border bg-background-card p-4 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* Mini gradient banner */}
              <div
                className={`h-20 rounded-lg bg-gradient-to-br ${getCategoryGradient(event.category)} mb-3 opacity-80 group-hover:opacity-100 transition-opacity`}
                aria-hidden="true"
              />
              <h3 className="font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                {event.title}
              </h3>
              <p className="text-sm text-foreground-secondary mt-1 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatShortDate(event.startDate)}
              </p>
              {event.venue && (
                <p className="text-sm text-foreground-secondary mt-0.5 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {event.venue.name}
                </p>
              )}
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
      <div className="text-center py-12" role="alert">
        <p className="text-foreground-secondary mb-4">{t('eventNotFound')}</p>
        <Button variant="outline" asChild>
          <Link href="/events">{t('backToEvents')}</Link>
        </Button>
      </div>
    );
  }

  const event = data.event;

  return (
    <article aria-labelledby="event-title">
      {/* ─── Hero Banner ─── */}
      <div
        className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${getCategoryGradient(event.category)} mb-8`}
      >
        {/* Decorative pattern overlay */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',
            backgroundSize: '60px 60px, 80px 80px',
          }}
          aria-hidden="true"
        />
        {/* Content */}
        <div className="relative px-6 py-12 md:px-10 md:py-16 lg:py-20">
          <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2 text-white/80 hover:text-white hover:bg-white/10">
            <Link href="/events" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t('backToEvents')}
            </Link>
          </Button>

          {event.category && (
            <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full bg-white/20 text-white backdrop-blur-sm mb-4">
              {event.category}
            </span>
          )}

          <h1
            id="event-title"
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-white max-w-3xl"
          >
            {event.title}
          </h1>

          <p className="text-white/70 mt-3 text-lg">
            {t('by', { company: event.company.name })}
          </p>
        </div>
      </div>

      {/* ─── Action Bar ─── */}
      <div className="flex flex-wrap items-center gap-3 mb-8">
        <Button asChild size="lg">
          <Link href={`/events/${fromRelayId(id)}/purchase`} className="font-semibold">
            {t('buyTickets')}
          </Link>
        </Button>
        <ShareButton title={event.title} text={event.description ?? event.title} />
        <CopyLinkButton />
      </div>

      {/* ─── Info Cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {/* Date card */}
        <div className="rounded-xl border border-border bg-background-card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
              <Calendar className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <span className="text-sm font-medium text-foreground">{t('date')}</span>
          </div>
          <dl>
            <dt className="text-xs text-foreground-secondary uppercase tracking-wide">
              {t('start')}
            </dt>
            <dd className="text-sm text-foreground mb-2">
              {formatDate(event.startDate)}
            </dd>
            <dt className="text-xs text-foreground-secondary uppercase tracking-wide">
              {t('end')}
            </dt>
            <dd className="text-sm text-foreground">
              {formatDate(event.endDate)}
            </dd>
          </dl>
        </div>

        {/* Venue card */}
        <div className="rounded-xl border border-border bg-background-card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
              <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <span className="text-sm font-medium text-foreground">{t('venue')}</span>
          </div>
          {event.venue ? (
            <div>
              <p className="text-sm font-medium text-foreground">{event.venue.name}</p>
              <p className="text-sm text-foreground-secondary mt-1">
                {event.venue.address}
              </p>
            </div>
          ) : (
            <p className="text-sm text-foreground-secondary">{t('noVenue')}</p>
          )}
        </div>

        {/* Capacity card */}
        <div className="rounded-xl border border-border bg-background-card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
              <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <span className="text-sm font-medium text-foreground">{t('capacity')}</span>
          </div>
          {event.venue?.capacity ? (
            <p className="text-2xl font-bold text-foreground">
              {event.venue.capacity.toLocaleString()}
              <span className="text-sm font-normal text-foreground-secondary ml-1">
                {t('capacityPeople', { count: '' }).trim()}
              </span>
            </p>
          ) : (
            <p className="text-sm text-foreground-secondary">—</p>
          )}
        </div>
      </div>

      {/* ─── Tags ─── */}
      {event.tags && event.tags.length > 0 && (
        <div className="mb-8">
          <ul
            className="flex flex-wrap gap-2 list-none p-0"
            aria-label={t('eventTags')}
          >
            {event.tags.map((tag: string) => (
              <li
                key={tag}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full bg-background-surface text-foreground-secondary border border-border hover:border-primary/30 transition-colors"
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                {tag}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ─── Description ─── */}
      {event.description && (
        <section aria-labelledby="event-about" className="mb-12">
          <h2
            id="event-about"
            className="text-xl font-semibold text-foreground mb-4"
          >
            {t('aboutThisEvent')}
          </h2>
          <div className="prose prose-invert max-w-none">
            <p className="text-foreground-secondary whitespace-pre-wrap leading-relaxed">
              {event.description}
            </p>
          </div>
        </section>
      )}

      {/* ─── Related Events ─── */}
      {event.category && (
        <RelatedEvents category={event.category} excludeId={id} />
      )}
    </article>
  );
}
