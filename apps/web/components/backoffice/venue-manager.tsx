'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2, Plus, Pencil, X } from 'lucide-react';
import {
  VENUES_QUERY,
  CREATE_VENUE_MUTATION,
  UPDATE_VENUE_MUTATION,
} from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { createVenueSchema, type CreateVenueInput } from '@/lib/backoffice/validation/schemas';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { useAuthStore } from '@/lib/auth/token-store';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Venue {
  id: string;
  name: string;
  address: string;
  capacity: number;
  layoutType: string;
}

interface VenueEdge {
  node: Venue;
  cursor: string;
}

interface VenuesData {
  venues: {
    edges: VenueEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface VenueManagerProps {
  readonly companyId: string;
}

type FormMode = 'closed' | 'create' | 'edit';

const LAYOUT_OPTIONS = [
  { value: 'general_admission' },
  { value: 'seated' },
  { value: 'mixed' },
] as const;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function VenueManager({ companyId }: VenueManagerProps) {
  const t = useTranslations('companies.detail');
  const tCommon = useTranslations('common');
  const addToast = useToastStore((s) => s.addToast);
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.globalRole === 'SUPERADMIN';

  const [formMode, setFormMode] = useState<FormMode>('closed');
  const [editingVenueId, setEditingVenueId] = useState<string | null>(null);

  const { data, loading, fetchMore, refetch } = useQuery<VenuesData>(VENUES_QUERY, {
    variables: { companyId, first: 20 },
    skip: !companyId,
  });

  const form = useForm<CreateVenueInput>({
    resolver: zodResolver(createVenueSchema),
    defaultValues: {
      name: '',
      address: '',
      capacity: 1,
      layoutType: 'general_admission',
    },
  });

  const [createVenue, { loading: createLoading }] = useMutation(CREATE_VENUE_MUTATION, {
    onCompleted: () => {
      addToast({ type: 'success', message: t('venueSuccess'), duration: 5000 });
      form.reset();
      setFormMode('closed');
      void refetch();
    },
    onError: (err) => {
      addToast({ type: 'error', message: err.message });
    },
  });

  const [updateVenue, { loading: updateLoading }] = useMutation(UPDATE_VENUE_MUTATION, {
    onCompleted: () => {
      addToast({ type: 'success', message: t('venueSuccess'), duration: 5000 });
      form.reset();
      setFormMode('closed');
      setEditingVenueId(null);
      void refetch();
    },
    onError: (err) => {
      addToast({ type: 'error', message: err.message });
    },
  });

  const isSaving = createLoading || updateLoading;

  const venues = data?.venues.edges.map((e) => e.node) ?? [];
  const hasNextPage = data?.venues.pageInfo.hasNextPage ?? false;

  const handleLoadMore = () => {
    if (!data?.venues.pageInfo.endCursor) return;
    void fetchMore({
      variables: { after: data.venues.pageInfo.endCursor },
      // Append the new page instead of replacing the current one.
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult?.venues) return prev;
        return {
          venues: {
            ...fetchMoreResult.venues,
            edges: [...(prev.venues?.edges ?? []), ...fetchMoreResult.venues.edges],
          },
        };
      },
    });
  };

  const openCreateForm = () => {
    form.reset({ name: '', address: '', capacity: 1, layoutType: 'general_admission' });
    setEditingVenueId(null);
    setFormMode('create');
  };

  const openEditForm = (venue: Venue) => {
    form.reset({
      name: venue.name,
      address: venue.address,
      capacity: venue.capacity,
      layoutType: venue.layoutType as CreateVenueInput['layoutType'],
    });
    setEditingVenueId(venue.id);
    setFormMode('edit');
  };

  const closeForm = () => {
    form.reset();
    setFormMode('closed');
    setEditingVenueId(null);
  };

  const onSubmit = (values: CreateVenueInput) => {
    if (formMode === 'create') {
      void createVenue({
        variables: { input: { ...values, companyId } },
      });
    } else if (formMode === 'edit' && editingVenueId) {
      void updateVenue({
        variables: { id: editingVenueId, input: values },
      });
    }
  };

  return (
    <section aria-labelledby="venues-heading" className="rounded-lg border border-border">
      {/* Header */}
      <div className="px-4 py-3 bg-background-surface rounded-t-lg flex items-center justify-between">
        <h2 id="venues-heading" className="text-sm font-semibold text-foreground">
          {t('venues')}
        </h2>
        {isSuperAdmin && formMode === 'closed' && (
          <Button
            variant="outline"
            size="sm"
            onClick={openCreateForm}
            aria-label={t('createVenue')}
          >
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            {t('createVenue')}
          </Button>
        )}
      </div>

      {/* Create/Edit form */}
      {formMode !== 'closed' && isSuperAdmin && (
        <div className="px-4 py-4 border-b border-border bg-background-surface/50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">
              {formMode === 'create' ? t('createVenue') : t('editVenue')}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-foreground-secondary hover:text-foreground"
              aria-label={t('closeVenueForm')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="venue-name"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('venueName')}
                  </label>
                  <Input
                    id="venue-name"
                    placeholder={t('venueNamePlaceholder')}
                    disabled={isSaving}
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
                    htmlFor="venue-capacity"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('venueCapacity')}
                  </label>
                  <Input
                    id="venue-capacity"
                    type="number"
                    min={1}
                    max={500000}
                    disabled={isSaving}
                    {...form.register('capacity', { valueAsNumber: true })}
                  />
                  {form.formState.errors.capacity && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.capacity.message}
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label
                  htmlFor="venue-address"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {t('venueAddress')}
                </label>
                <Input
                  id="venue-address"
                  placeholder={t('venueAddressPlaceholder')}
                  disabled={isSaving}
                  {...form.register('address')}
                />
                {form.formState.errors.address && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.address.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="venue-layout"
                  className="block text-xs font-medium text-foreground-secondary mb-1"
                >
                  {t('venueLayoutType')}
                </label>
                <select
                  id="venue-layout"
                  disabled={isSaving}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  {...form.register('layoutType')}
                >
                  {LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {t(`venueLayout.${opt.value}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={isSaving}>
                  {isSaving && (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" aria-hidden="true" />
                  )}
                  {formMode === 'create' ? t('createVenue') : t('editVenue')}
                </Button>
              </div>
            </form>
          </FormProvider>
        </div>
      )}

      {/* Venues list */}
      {loading && (
        <div className="px-4 py-4">
          <p className="text-sm text-foreground-secondary">{t('loadingVenues')}</p>
        </div>
      )}
      {!loading && venues.length === 0 && (
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          {t('noVenues')}
        </p>
      )}
      {!loading && venues.length > 0 && (
        <>
          <table className="w-full text-sm">
            <thead className="bg-background-surface">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  {t('venueName')}
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  {t('venueAddress')}
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  {t('venueCapacity')}
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                  {t('venueLayoutLabel')}
                </th>
                {isSuperAdmin && (
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {tCommon('actions')}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {venues.map((venue) => (
                <tr key={venue.id} className="hover:bg-background-surface/50">
                  <td className="px-4 py-3 font-medium text-foreground">{venue.name}</td>
                  <td className="px-4 py-3 text-foreground-secondary">{venue.address}</td>
                  <td className="px-4 py-3 text-foreground-secondary">
                    {venue.capacity.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border bg-muted text-foreground-secondary border-border">
                      {t(`venueLayout.${venue.layoutType}`)}
                    </span>
                  </td>
                  {isSuperAdmin && (
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(venue)}
                        className="text-primary hover:text-primary/80 text-xs inline-flex items-center gap-1"
                        aria-label={t('editVenueWithName', { name: venue.name })}
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        {tCommon('edit')}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {hasNextPage && (
            <div className="px-4 py-3 border-t border-border">
              <Button variant="outline" size="sm" onClick={handleLoadMore} aria-label={tCommon('loadMore')}>
                {tCommon('loadMore')}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
