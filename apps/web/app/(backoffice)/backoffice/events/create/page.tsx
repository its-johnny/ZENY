'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import {
  ADMIN_COMPANIES_QUERY,
  VENUES_QUERY,
  CREATE_EVENT_MUTATION,
} from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { AdminFormField } from '@/components/backoffice/form-field';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import {
  createEventSchema,
  type CreateEventInput,
} from '@/lib/backoffice/validation/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CompanyNode {
  id: string;
  name: string;
}

interface CompanyEdge {
  node: CompanyNode;
  cursor: string;
}

interface CompaniesData {
  companies: {
    edges: CompanyEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface VenueNode {
  id: string;
  name: string;
  address: string;
  capacity: number;
  layoutType: string;
}

interface VenueEdge {
  node: VenueNode;
  cursor: string;
}

interface VenuesData {
  venues: {
    edges: VenueEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface CreateEventData {
  createEvent: {
    id: string;
    title: string;
    visibility: string;
    startDate: string;
    endDate: string;
  };
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CreateEventPage() {
  const t = useTranslations('events.create');
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: '',
      startDate: '',
      endDate: '',
      companyId: '',
      venueId: '',
      description: '',
      category: '',
    },
  });

  const selectedCompanyId = form.watch('companyId');

  // Fetch all companies for the company selector
  const { data: companiesData } = useQuery<CompaniesData>(ADMIN_COMPANIES_QUERY, {
    variables: { first: 100 },
  });

  const companies: CompanyNode[] =
    companiesData?.companies?.edges?.map((e) => e.node) ?? [];

  // Fetch venues filtered by selected company
  const { data: venuesData } = useQuery<VenuesData>(VENUES_QUERY, {
    variables: { companyId: selectedCompanyId, first: 100 },
    skip: !selectedCompanyId,
  });

  const venues: VenueNode[] =
    venuesData?.venues?.edges?.map((e) => e.node) ?? [];

  // Reset venue selection when company changes
  useEffect(() => {
    form.setValue('venueId', '');
  }, [selectedCompanyId, form]);

  // Create event mutation
  const [createEvent, { loading }] = useMutation<CreateEventData>(CREATE_EVENT_MUTATION, {
    onCompleted: (data) => {
      const eventId = data?.createEvent?.id;
      addToast({ type: 'success', message: t('success'), duration: 5000 });
      router.push(`/backoffice/events/${eventId}`);
    },
    onError: (error) => {
      setServerError(error.message);
      addToast({ type: 'error', message: error.message });
    },
  });

  const onSubmit = async (data: CreateEventInput) => {
    setServerError(null);

    const input: Record<string, string | undefined> = {
      title: data.title,
      startDate: data.startDate,
      endDate: data.endDate,
      companyId: data.companyId,
      venueId: data.venueId,
    };

    if (data.description) {
      input.description = data.description;
    }

    if (data.category) {
      input.category = data.category;
    }

    await createEvent({ variables: { input } });
  };

  return (
    <div className="space-y-6">
      {/* Header with back link */}
      <div>
        <Link
          href="/backoffice/events"
          className="text-sm text-foreground-secondary hover:text-foreground transition-colors"
        >
          ← {t('title')}
        </Link>
        <h1 className="text-2xl font-bold text-foreground mt-2">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      {/* Server error display */}
      {serverError && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
        >
          {serverError}
        </div>
      )}

      {/* Form */}
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="max-w-lg space-y-5"
          noValidate
        >
          {/* Title */}
          <AdminFormField<CreateEventInput>
            name="title"
            label={t('titleLabel')}
            placeholder={t('titlePlaceholder')}
          />

          {/* Start Date */}
          <AdminFormField<CreateEventInput>
            name="startDate"
            label={t('startDateLabel')}
            type="datetime-local"
            render={(field) => (
              <input
                type="datetime-local"
                name={field.name}
                ref={field.ref as React.Ref<HTMLInputElement>}
                value={toDatetimeLocalValue(field.value as string)}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val ? new Date(val).toISOString() : '');
                }}
                onBlur={field.onBlur}
                disabled={field.disabled}
                className="flex w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            )}
          />

          {/* End Date */}
          <AdminFormField<CreateEventInput>
            name="endDate"
            label={t('endDateLabel')}
            type="datetime-local"
            render={(field) => (
              <input
                type="datetime-local"
                name={field.name}
                ref={field.ref as React.Ref<HTMLInputElement>}
                value={toDatetimeLocalValue(field.value as string)}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val ? new Date(val).toISOString() : '');
                }}
                onBlur={field.onBlur}
                disabled={field.disabled}
                className="flex w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            )}
          />

          {/* Company Selector */}
          <AdminFormField<CreateEventInput>
            name="companyId"
            label={t('companyLabel')}
            render={(field) => (
              <select
                name={field.name}
                ref={field.ref as React.Ref<HTMLSelectElement>}
                value={(field.value as string) ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
                onBlur={field.onBlur}
                disabled={field.disabled}
                aria-label={t('companyLabel')}
                className="flex w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">{t('companyPlaceholder')}</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            )}
          />

          {/* Venue Selector */}
          <AdminFormField<CreateEventInput>
            name="venueId"
            label={t('venueLabel')}
            disabled={!selectedCompanyId}
            render={(field) => (
              <div>
                <select
                  name={field.name}
                  ref={field.ref as React.Ref<HTMLSelectElement>}
                  value={(field.value as string) ?? ''}
                  onChange={(e) => field.onChange(e.target.value)}
                  onBlur={field.onBlur}
                  disabled={!selectedCompanyId || field.disabled}
                  aria-label={t('venueLabel')}
                  className="flex w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">{t('venuePlaceholder')}</option>
                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name}
                    </option>
                  ))}
                </select>
                {!selectedCompanyId && (
                  <p className="mt-1 text-xs text-foreground-secondary">
                    {t('venueDisabledHint')}
                  </p>
                )}
              </div>
            )}
          />

          {/* Description */}
          <AdminFormField<CreateEventInput>
            name="description"
            label={t('descriptionLabel')}
            render={(field) => (
              <textarea
                name={field.name}
                ref={field.ref as React.Ref<HTMLTextAreaElement>}
                value={(field.value as string) ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
                onBlur={field.onBlur}
                disabled={field.disabled}
                placeholder={t('descriptionPlaceholder')}
                rows={3}
                className="flex w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            )}
          />

          {/* Category */}
          <AdminFormField<CreateEventInput>
            name="category"
            label={t('categoryLabel')}
            placeholder={t('categoryPlaceholder')}
          />

          {/* Submit */}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? t('creating') : t('submitButton')}
          </Button>
        </form>
      </FormProvider>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Converts an ISO datetime string to the format expected by datetime-local inputs
 * (YYYY-MM-DDTHH:mm). Returns empty string for falsy values.
 */
function toDatetimeLocalValue(isoString: string | undefined | null): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    // Format as YYYY-MM-DDTHH:mm (local time)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  } catch {
    return '';
  }
}
