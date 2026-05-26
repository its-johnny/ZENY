'use client';

import { useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2, Pencil, X } from 'lucide-react';
import {
  EVENT_QUERY,
  UPDATE_EVENT_MUTATION,
  PUBLISH_EVENT_MUTATION,
  ARCHIVE_EVENT_MUTATION,
  EVENT_TICKET_TYPES_QUERY,
} from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { createEventSchema, type CreateEventInput } from '@/lib/backoffice/validation/schemas';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { useAuthStore } from '@/lib/auth/token-store';
import { DetailView } from '@/components/backoffice/detail-view';
import { ErrorDisplay } from '@/components/backoffice/error-display';
import { PageSkeleton } from '@/components/backoffice/page-skeleton';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { ConfirmDialog } from '@/components/backoffice/confirm-dialog';
import { TicketTypeManager } from '@/components/backoffice/ticket-type-manager';
import { OrderList } from '@/components/backoffice/order-list';
import { ScannerTokenManager } from '@/components/backoffice/scanner-token-manager';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface EventDetail {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[] | null;
  startDate: string;
  endDate: string;
  visibility: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  metadata: Record<string, unknown> | null;
  company: { id: string; name: string; logoUrl: string | null };
  venue: {
    id: string;
    name: string;
    address: string;
    capacity: number;
    layoutType: string;
    latitude: number | null;
    longitude: number | null;
  };
  createdAt: string;
  updatedAt: string;
}

interface EventDetailData {
  event: EventDetail | null;
}

interface TicketType {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  currency: string;
  quantity: number;
  soldCount: number;
  available: number;
  saleStart: string | null;
  saleEnd: string | null;
  eventId: string;
}

interface TicketTypesData {
  eventTicketTypes: TicketType[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VISIBILITY_BADGE: Record<string, string> = {
  DRAFT: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
  PUBLISHED: 'bg-green-500/20 text-green-600 border-green-500/30',
  ARCHIVED: 'bg-muted text-foreground-secondary border-border',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(cents: number, currency: string): string {
  const amount = cents / 100;
  const symbols: Record<string, string> = { EUR: '€', USD: '$', GBP: '£' };
  const symbol = symbols[currency] ?? '€';
  return `${symbol}${amount.toFixed(2)}`;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations('events.detail');
  const tEvents = useTranslations('events');
  const addToast = useToastStore((s) => s.addToast);
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';

  const [isEditing, setIsEditing] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);

  // Fetch event detail
  const { data, loading, error, refetch } = useQuery<EventDetailData>(EVENT_QUERY, {
    variables: { id },
    skip: !id,
  });

  // Fetch ticket types
  const {
    data: ticketTypesData,
    refetch: refetchTicketTypes,
  } = useQuery<TicketTypesData>(EVENT_TICKET_TYPES_QUERY, {
    variables: { eventId: id },
    skip: !id,
  });

  const event = data?.event;
  const ticketTypes = ticketTypesData?.eventTicketTypes ?? [];
  const tc = useTranslations('common');

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);

  // Aggregate ticket statistics
  const stats = useMemo(() => {
    if (!ticketTypes.length) return { totalSold: 0, totalRevenue: '—', remaining: 0 };
    const totalSold = ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
    const totalRevenueCents = ticketTypes.reduce(
      (sum, tt) => sum + tt.price * tt.soldCount,
      0,
    );
    const remaining = ticketTypes.reduce(
      (sum, tt) => sum + (tt.quantity - tt.soldCount),
      0,
    );
    const currency = ticketTypes[0]?.currency ?? 'EUR';
    return {
      totalSold,
      totalRevenue: formatPrice(totalRevenueCents, currency),
      remaining,
    };
  }, [ticketTypes]);

  // Publish mutation
  const [publishEvent, { loading: publishLoading }] = useMutation(PUBLISH_EVENT_MUTATION, {
    onCompleted: () => {
      addToast({ type: 'success', message: t('publishSuccess'), duration: 5000 });
      setPublishDialogOpen(false);
      void refetch();
    },
    onError: (err) => {
      addToast({ type: 'error', message: err.message });
      setPublishDialogOpen(false);
    },
  });

  // Archive mutation
  const [archiveEvent, { loading: archiveLoading }] = useMutation(ARCHIVE_EVENT_MUTATION, {
    onCompleted: () => {
      addToast({ type: 'success', message: t('archiveSuccess'), duration: 5000 });
      setArchiveDialogOpen(false);
      void refetch();
    },
    onError: (err) => {
      addToast({ type: 'error', message: err.message });
      setArchiveDialogOpen(false);
    },
  });

  // Loading state
  if (loading && !timedOut) {
    return <PageSkeleton />;
  }

  // Timeout state
  if (timedOut) {
    return (
      <ErrorDisplay
        error={{ message: tc('timeoutError') }}
        onRetry={() => refetch()}
      />
    );
  }

  // Error state
  if (error) {
    return (
      <ErrorDisplay
        error={error}
        onRetry={() => refetch()}
        isNetworkError={'networkError' in error && !!error.networkError}
      />
    );
  }

  // Not found
  if (!event) {
    return (
      <DetailView
        title=""
        breadcrumbs={[
          { label: tEvents('title'), href: '/backoffice/events' },
          { label: 'Not Found' },
        ]}
      >
        <p className="text-foreground-secondary">{t('notFound')}</p>
      </DetailView>
    );
  }

  // Visibility-based action gating
  const canPublish = event.visibility === 'DRAFT';
  const canArchive = event.visibility === 'PUBLISHED' || event.visibility === 'DRAFT';
  const showPublish = canPublish && event.visibility !== 'ARCHIVED';
  const showArchive = canArchive && event.visibility !== 'ARCHIVED';

  return (
    <DetailView
      title={event.title}
      subtitle={event.company.name}
      breadcrumbs={[
        { label: tEvents('title'), href: '/backoffice/events' },
        { label: event.title },
      ]}
      actions={
        <div className="flex items-center gap-2">
          {/* Publish action — only for DRAFT events */}
          {isSuperAdmin && showPublish && event.visibility === 'DRAFT' && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setPublishDialogOpen(true)}
            >
              {tEvents('publish')}
            </Button>
          )}
          {/* Archive action — for DRAFT and PUBLISHED events */}
          {isSuperAdmin && showArchive && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setArchiveDialogOpen(true)}
            >
              {tEvents('archive')}
            </Button>
          )}
          {/* Edit button */}
          {isSuperAdmin && !isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              aria-label={t('editEvent')}
            >
              <Pencil className="h-4 w-4 mr-1" aria-hidden="true" />
              {t('editEvent')}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-6 max-w-5xl">
        {/* Visibility badge */}
        <div>
          <span
            className={[
              'inline-flex items-center px-2.5 py-1 rounded text-xs font-medium border',
              VISIBILITY_BADGE[event.visibility] ?? VISIBILITY_BADGE['DRAFT'],
            ].join(' ')}
          >
            {tEvents(`visibility.${event.visibility.toLowerCase()}`)}
          </span>
        </div>

        {/* Event details or edit form */}
        {isEditing && isSuperAdmin ? (
          <EventEditForm
            event={event}
            onCancel={() => setIsEditing(false)}
            onSuccess={() => {
              setIsEditing(false);
              addToast({ type: 'success', message: t('updateSuccess'), duration: 5000 });
              void refetch();
            }}
          />
        ) : (
          <EventDetails event={event} />
        )}

        {/* Ticket statistics */}
        <section aria-labelledby="stats-heading" className="rounded-lg border border-border">
          <div className="px-4 py-3 bg-background-surface rounded-t-lg">
            <h2 id="stats-heading" className="text-sm font-semibold text-foreground">
              {t('statistics')}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{stats.totalSold}</p>
              <p className="text-xs text-foreground-secondary">{t('totalSold')}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{stats.totalRevenue}</p>
              <p className="text-xs text-foreground-secondary">{t('totalRevenue')}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{stats.remaining}</p>
              <p className="text-xs text-foreground-secondary">{t('remaining')}</p>
            </div>
          </div>
        </section>

        {/* Ticket Type Manager */}
        <TicketTypeManager
          eventId={event.id}
          ticketTypes={ticketTypes}
          onRefresh={() => void refetchTicketTypes()}
        />

        {/* Orders */}
        <OrderList eventId={event.id} />

        {/* Scanner Tokens */}
        <ScannerTokenManager eventId={event.id} />
      </div>

      {/* Publish confirmation dialog */}
      <ConfirmDialog
        open={publishDialogOpen}
        onOpenChange={setPublishDialogOpen}
        title={t('publishConfirmTitle')}
        description={t('publishConfirmDescription')}
        confirmLabel={tEvents('publish')}
          onConfirm={() => void publishEvent({ variables: { eventId: event.id } })}
        loading={publishLoading}
      />

      {/* Archive confirmation dialog */}
      <ConfirmDialog
        open={archiveDialogOpen}
        onOpenChange={setArchiveDialogOpen}
        title={t('archiveConfirmTitle')}
        description={t('archiveConfirmDescription')}
        confirmLabel={tEvents('archive')}
        variant="destructive"
          onConfirm={() => void archiveEvent({ variables: { eventId: event.id } })}
        loading={archiveLoading}
      />
    </DetailView>
  );
}

// ---------------------------------------------------------------------------
// Event Details (read-only)
// ---------------------------------------------------------------------------

function EventDetails({ event }: Readonly<{ event: EventDetail }>) {
  const t = useTranslations('events.detail');
  const tc = useTranslations('common');

  return (
    <section
      aria-labelledby="event-details-heading"
      className="rounded-lg border border-border divide-y divide-border"
    >
      <div className="px-4 py-3 bg-background-surface rounded-t-lg">
        <h2 id="event-details-heading" className="text-sm font-semibold text-foreground">
          {t('title')}
        </h2>
      </div>
      <DetailRow label={t('category')} value={event.category ?? '—'} />
      <DetailRow
        label={t('tags')}
        value={
          event.tags && event.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border bg-muted text-foreground-secondary border-border"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            '—'
          )
        }
      />
      <DetailRow
        label={t('startDate')}
        value={new Date(event.startDate).toLocaleString()}
      />
      <DetailRow
        label={t('endDate')}
        value={new Date(event.endDate).toLocaleString()}
      />
      <DetailRow label={t('venue')} value={`${event.venue.name} — ${event.venue.address}`} />
      <DetailRow label={t('company')} value={event.company.name} />
      <DetailRow
        label={tc('createdAt')}
        value={new Date(event.createdAt).toLocaleString()}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Event Edit Form (inline)
// ---------------------------------------------------------------------------

function EventEditForm({
  event,
  onCancel,
  onSuccess,
}: Readonly<{
  event: EventDetail;
  onCancel: () => void;
  onSuccess: () => void;
}>) {
  const t = useTranslations('events.detail');
  const tc = useTranslations('common');
  const tForm = useTranslations('events.form');
  const addToast = useToastStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: event.title,
      startDate: event.startDate,
      endDate: event.endDate,
      companyId: event.company.id,
      venueId: event.venue.id,
      description: event.description ?? '',
      category: event.category ?? '',
    },
  });

  const [updateEvent, { loading }] = useMutation(UPDATE_EVENT_MUTATION, {
    onCompleted: () => {
      onSuccess();
    },
    onError: (err) => {
      setServerError(err.message);
      addToast({ type: 'error', message: err.message });
    },
  });

  const onSubmit = (values: CreateEventInput) => {
    setServerError(null);
    void updateEvent({
      variables: {
        eventId: event.id,
        input: {
          title: values.title,
          description: values.description || null,
          category: values.category || null,
          startDate: values.startDate,
          endDate: values.endDate,
        },
      },
    });
  };

  return (
    <section
      aria-labelledby="edit-event-heading"
      className="rounded-lg border border-border"
    >
      <div className="px-4 py-3 bg-background-surface rounded-t-lg flex items-center justify-between">
        <h2 id="edit-event-heading" className="text-sm font-semibold text-foreground">
          {t('editEvent')}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-foreground-secondary hover:text-foreground"
          aria-label={tc('cancel')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-4">
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label
                htmlFor="edit-title"
                className="block text-xs font-medium text-foreground-secondary mb-1"
              >
                {tForm('title')}
              </label>
              <Input
                id="edit-title"
                disabled={loading}
                {...form.register('title')}
              />
              {form.formState.errors.title && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="edit-description"
                className="block text-xs font-medium text-foreground-secondary mb-1"
              >
                {tForm('description')}
              </label>
              <textarea
                id="edit-description"
                rows={3}
                disabled={loading}
                className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 resize-none"
                {...form.register('description')}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-category"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {tForm('category')}
                </label>
                <Input
                  id="edit-category"
                  disabled={loading}
                  {...form.register('category')}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-start-date"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {tForm('startDate')}
                </label>
                <Input
                  id="edit-start-date"
                  type="datetime-local"
                  disabled={loading}
                  {...form.register('startDate')}
                />
                {form.formState.errors.startDate && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.startDate.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="edit-end-date"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {tForm('endDate')}
                </label>
                <Input
                  id="edit-end-date"
                  type="datetime-local"
                  disabled={loading}
                  {...form.register('endDate')}
                />
                {form.formState.errors.endDate && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.endDate.message}
                  </p>
                )}
              </div>
            </div>

            {serverError && (
              <p role="alert" className="text-sm text-destructive">
                {serverError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCancel}
                disabled={loading}
              >
                {tc('cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={loading}>
                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" aria-hidden="true" />
                )}
                {tc('save')}
              </Button>
            </div>
          </form>
        </FormProvider>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function DetailRow({
  label,
  value,
}: Readonly<{
  label: string;
  value: React.ReactNode;
}>) {
  return (
    <div className="flex items-start px-4 py-3 gap-4">
      <span className="w-36 flex-shrink-0 text-sm text-foreground-secondary">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}
