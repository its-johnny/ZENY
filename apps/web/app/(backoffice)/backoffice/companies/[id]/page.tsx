'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2, Pencil, X } from 'lucide-react';
import { ADMIN_COMPANY_QUERY, UPDATE_COMPANY_MUTATION, ADMIN_EVENTS_QUERY } from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { createCompanySchema, type CreateCompanyInput } from '@/lib/backoffice/validation/schemas';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { useAuthStore } from '@/lib/auth/token-store';
import { DetailView } from '@/components/backoffice/detail-view';
import { ErrorDisplay } from '@/components/backoffice/error-display';
import { PageSkeleton } from '@/components/backoffice/page-skeleton';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { MemberManager } from '@/components/backoffice/member-manager';
import { VenueManager } from '@/components/backoffice/venue-manager';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Manager {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: string;
  createdAt?: string;
}

interface CompanyDetail {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string;
  website: string | null;
  settings: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  managers: Manager[];
}

interface CompanyDetailData {
  company: CompanyDetail | null;
}

interface EventNode {
  id: string;
  title: string;
  startDate: string;
  visibility: string;
}

interface EventEdge {
  node: EventNode;
  cursor: string;
}

interface EventsData {
  events: {
    edges: EventEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

// ---------------------------------------------------------------------------
// Visibility badge colors
// ---------------------------------------------------------------------------

const VISIBILITY_BADGE: Record<string, string> = {
  DRAFT: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  PUBLISHED: 'bg-green-500/20 text-green-400 border-green-500/30',
  ARCHIVED: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations('companies.detail');
  const addToast = useToastStore((s) => s.addToast);
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';

  const [isEditing, setIsEditing] = useState(false);

  const { data, loading, error, refetch } = useQuery<CompanyDetailData>(
    ADMIN_COMPANY_QUERY,
    {
      variables: { id },
      skip: !id,
    },
  );

  // Fetch company events (20 most recent)
  const { data: eventsData } = useQuery<EventsData>(ADMIN_EVENTS_QUERY, {
    variables: { search: null, visibility: null, first: 20 },
    skip: !id,
  });

  const company = data?.company;
  const tc = useTranslations('common');

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(loading);

  // Filter events belonging to this company
  const companyEvents = (eventsData?.events.edges ?? [])
    .map((e) => e.node)
    .filter((event) => {
      // The ADMIN_EVENTS_QUERY includes company info in the node
      const eventWithCompany = event as EventNode & { company?: { id: string } };
      return eventWithCompany.company?.id === id;
    })
    .slice(0, 20);

  if (loading && !timedOut) {
    return <PageSkeleton />;
  }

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

  if (!company) {
    return (
      <DetailView
        title=""
        breadcrumbs={[
          { label: 'Companies', href: '/backoffice/companies' },
          { label: 'Not Found' },
        ]}
      >
        <p className="text-foreground-secondary">{t('notFound')}</p>
      </DetailView>
    );
  }

  return (
    <DetailView
      title={company.name}
      subtitle={company.description ?? undefined}
      breadcrumbs={[
        { label: 'Companies', href: '/backoffice/companies' },
        { label: company.name },
      ]}
      actions={
        isSuperAdmin && !isEditing ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
            aria-label={t('editCompany')}
          >
            <Pencil className="h-4 w-4 mr-1" aria-hidden="true" />
            {t('editCompany')}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6 max-w-4xl">
        {/* Company header with logo */}
        <div className="flex items-center gap-4">
          {company.logoUrl ? (
            <Image
              src={company.logoUrl}
              alt={company.name}
              width={56}
              height={56}
              className="h-14 w-14 rounded-lg object-cover border border-border"
              unoptimized
            />
          ) : (
            <div className="h-14 w-14 rounded-lg bg-background-surface border border-border flex items-center justify-center text-xl font-bold text-foreground-secondary">
              {company.name[0]?.toUpperCase()}
            </div>
          )}
        </div>

        {/* Inline edit form or details display */}
        {isEditing && isSuperAdmin ? (
          <CompanyEditForm
            company={company}
            onCancel={() => setIsEditing(false)}
            onSuccess={() => {
              setIsEditing(false);
              addToast({ type: 'success', message: t('updateSuccess'), duration: 5000 });
              void refetch();
            }}
          />
        ) : (
          <CompanyDetails company={company} />
        )}

        {/* Member management */}
        <MemberManager
          companyId={company.id}
          companyName={company.name}
          managers={company.managers}
          onRefresh={() => void refetch()}
        />

        {/* Venue management */}
        <VenueManager companyId={company.id} />

        {/* Recent events */}
        <CompanyEventsSection events={companyEvents} />
      </div>
    </DetailView>
  );
}

// ---------------------------------------------------------------------------
// Company Details (read-only)
// ---------------------------------------------------------------------------

function CompanyDetails({ company }: Readonly<{ company: CompanyDetail }>) {
  const t = useTranslations('companies.detail');

  return (
    <section
      aria-labelledby="details-heading"
      className="rounded-lg border border-border divide-y divide-border"
    >
      <div className="px-4 py-3 bg-background-surface rounded-t-lg">
        <h2 id="details-heading" className="text-sm font-semibold text-foreground">
          {t('details')}
        </h2>
      </div>
      <DetailRow label={t('contactEmail')} value={company.contactEmail} />
      <DetailRow
        label={t('website')}
        value={
          company.website ? (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              {company.website}
            </a>
          ) : (
            '—'
          )
        }
      />
      <DetailRow
        label={t('settings')}
        value={
          company.settings ? (
            <pre className="text-xs bg-background-surface rounded p-2 overflow-x-auto max-w-md">
              {JSON.stringify(company.settings, null, 2)}
            </pre>
          ) : (
            '—'
          )
        }
      />
      <DetailRow label={t('created')} value={new Date(company.createdAt).toLocaleString()} />
      <DetailRow
        label={t('lastUpdated')}
        value={new Date(company.updatedAt).toLocaleString()}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Company Edit Form (inline)
// ---------------------------------------------------------------------------

function CompanyEditForm({
  company,
  onCancel,
  onSuccess,
}: Readonly<{
  company: CompanyDetail;
  onCancel: () => void;
  onSuccess: () => void;
}>) {
  const t = useTranslations('companies.detail');
  const tCompanies = useTranslations('companies');
  const tc = useTranslations('common');
  const addToast = useToastStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateCompanyInput>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: {
      name: company.name,
      contactEmail: company.contactEmail,
      description: company.description ?? '',
      website: company.website ?? '',
    },
  });

  const [updateCompany, { loading }] = useMutation(UPDATE_COMPANY_MUTATION, {
    onCompleted: () => {
      onSuccess();
    },
    onError: (err) => {
      setServerError(err.message);
      addToast({ type: 'error', message: err.message });
    },
  });

  const onSubmit = (values: CreateCompanyInput) => {
    setServerError(null);
    void updateCompany({
      variables: {
        id: company.id,
        input: {
          name: values.name,
          contactEmail: values.contactEmail,
          description: values.description || null,
          website: values.website || null,
        },
      },
    });
  };

  return (
    <section
      aria-labelledby="edit-heading"
      className="rounded-lg border border-border"
    >
      <div className="px-4 py-3 bg-background-surface rounded-t-lg flex items-center justify-between">
        <h2 id="edit-heading" className="text-sm font-semibold text-foreground">
          {t('editCompany')}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-foreground-secondary hover:text-foreground"
          aria-label={t('cancelEditing')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-4">
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-name"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {tCompanies('companyName')}
                </label>
                <Input
                  id="edit-name"
                  disabled={loading}
                  {...form.register('name')}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="edit-email"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {tCompanies('contactEmail')}
                </label>
                <Input
                  id="edit-email"
                  type="email"
                  disabled={loading}
                  {...form.register('contactEmail')}
                />
                {form.formState.errors.contactEmail && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.contactEmail.message}
                  </p>
                )}
              </div>
            </div>
            <div>
              <label
                htmlFor="edit-description"
                className="block text-xs font-medium text-foreground-secondary mb-1"
              >
                {tCompanies('description')}
              </label>
              <textarea
                id="edit-description"
                rows={3}
                disabled={loading}
                className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 resize-none"
                {...form.register('description')}
              />
              {form.formState.errors.description && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="edit-website"
                className="block text-xs font-medium text-foreground-secondary mb-1"
              >
                {tCompanies('website')}
              </label>
              <Input
                id="edit-website"
                type="url"
                placeholder="https://example.com"
                disabled={loading}
                {...form.register('website')}
              />
              {form.formState.errors.website && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.website.message}
                </p>
              )}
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
// Company Events Section
// ---------------------------------------------------------------------------

function CompanyEventsSection({ events }: Readonly<{ events: EventNode[] }>) {
  const t = useTranslations('companies.detail');
  const tColumns = useTranslations('events.columns');
  const tVisibility = useTranslations('events.visibility');

  return (
    <section aria-labelledby="events-heading" className="rounded-lg border border-border">
      <div className="px-4 py-3 bg-background-surface rounded-t-lg">
        <h2 id="events-heading" className="text-sm font-semibold text-foreground">
          {t('recentEvents', { count: events.length })}
        </h2>
      </div>
      {events.length === 0 ? (
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          {t('noEvents')}
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {tColumns('title')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {tColumns('startDate')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {tColumns('visibility')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-background-surface/50">
                <td className="px-4 py-3">
                  <Link
                    href={`/backoffice/events/${event.id}`}
                    className="text-primary hover:underline font-medium"
                  >
                    {event.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {new Date(event.startDate).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
                      VISIBILITY_BADGE[event.visibility] ?? VISIBILITY_BADGE['DRAFT'],
                    ].join(' ')}
                  >
                    {tVisibility(event.visibility.toLowerCase())}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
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
