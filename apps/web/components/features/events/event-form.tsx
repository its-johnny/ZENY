'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import {
  CREATE_EVENT_MUTATION,
  UPDATE_EVENT_MUTATION,
  VENUES_QUERY,
} from '@zeny/api-client';
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@zeny/ui';

interface Venue {
  id: string;
  name: string;
  address: string;
}

interface EventData {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[];
  startDate: string;
  endDate: string;
  venue: { id: string; name: string; address: string };
}

interface EventFormProps {
  companyId: string;
  event?: EventData;
  onSuccess?: (eventId: string) => void;
}

function toDatetimeLocal(iso: string): string {
  return iso.slice(0, 16);
}

export function EventForm({ companyId, event, onSuccess }: EventFormProps) {
  const t = useTranslations('events');
  const tCommon = useTranslations('common');
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isEditing = !!event;

  const eventSchema = z
    .object({
      title: z.string().min(2, t('titleMin')).max(200),
      description: z.string().max(2000).optional(),
      category: z.string().max(100).optional(),
      tags: z.string().optional(),
      startDate: z.string().min(1, t('startDateRequired')),
      endDate: z.string().min(1, t('endDateRequired')),
      venueId: z.string().min(1, t('venueRequired')),
    })
    .refine((data) => new Date(data.startDate) < new Date(data.endDate), {
      message: t('endDateAfterStart'),
      path: ['endDate'],
    });

  type EventFormData = z.infer<typeof eventSchema>;

  const { data: venuesData, loading: venuesLoading } = useQuery<{
    venues: { edges: Array<{ node: Venue; cursor: string }> };
  }>(VENUES_QUERY, { variables: { companyId, first: 100 } });

  const form = useForm<EventFormData>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: event?.title ?? '',
      description: event?.description ?? '',
      category: event?.category ?? '',
      tags: event?.tags?.join(', ') ?? '',
      startDate: event?.startDate ? toDatetimeLocal(event.startDate) : '',
      endDate: event?.endDate ? toDatetimeLocal(event.endDate) : '',
      venueId: event?.venue?.id ?? '',
    },
  });

  const [createEvent, { loading: creating }] = useMutation(CREATE_EVENT_MUTATION, {
    onCompleted: (data: any) => {
      setSaved(true);
      setServerError(null);
      onSuccess?.(data.createEvent.id);
    },
    onError: (error) => {
      setServerError(error.message || t('createEventFailed'));
    },
  });

  const [updateEvent, { loading: updating }] = useMutation(UPDATE_EVENT_MUTATION, {
    onCompleted: () => {
      setSaved(true);
      setServerError(null);
      setTimeout(() => setSaved(false), 3000);
    },
    onError: (error) => {
      setServerError(error.message || t('updateEventFailed'));
    },
  });

  const loading = creating || updating;
  const venues = venuesData?.venues?.edges?.map((edge: { node: Venue }) => edge.node) ?? [];

  const onSubmit = (data: EventFormData) => {
    setSaved(false);
    setServerError(null);

    const tags = data.tags
      ? data.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    if (isEditing) {
      updateEvent({
        variables: {
          eventId: event.id,
          input: {
            title: data.title,
            description: data.description || null,
            category: data.category || null,
            tags,
            startDate: new Date(data.startDate).toISOString(),
            endDate: new Date(data.endDate).toISOString(),
            venueId: data.venueId,
          },
        },
      });
    } else {
      createEvent({
        variables: {
          companyId,
          input: {
            title: data.title,
            description: data.description || null,
            category: data.category || null,
            tags,
            startDate: new Date(data.startDate).toISOString(),
            endDate: new Date(data.endDate).toISOString(),
            venueId: data.venueId,
          }
        },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('eventTitle')}</FormLabel>
              <FormControl>
                <Input placeholder="Summer Music Festival" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('description')}</FormLabel>
              <FormControl>
                <textarea
                  {...field}
                  placeholder=""
                  rows={4}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('category')}</FormLabel>
                <FormControl>
                  <Input placeholder="Music, Sports, Arts…" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="tags"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('tags')}</FormLabel>
                <FormControl>
                  <Input placeholder="festival, outdoor, family" {...field} />
                </FormControl>
                <p className="text-xs text-muted-foreground">{t('tagsHint')}</p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('startDateTime')}</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('endDateTime')}</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="venueId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('venue')}</FormLabel>
              <FormControl>
                <select
                  {...field}
                  disabled={venuesLoading}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">
                    {venuesLoading ? t('loadingVenues') : t('selectVenue')}
                  </option>
                  {venues.map((venue: Venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name} — {venue.address}
                    </option>
                  ))}
                </select>
              </FormControl>
              {venues.length === 0 && !venuesLoading && (
                <p className="text-xs text-muted-foreground">
                  {t('noVenuesHint')}
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        {serverError && <p className="text-sm text-destructive" role="alert">{serverError}</p>}
        {saved && isEditing && (
          /* text-success uses --success CSS var: WCAG AA on dark bg (43.4) */
          <p className="text-sm text-success" role="status">{tCommon('savedSuccess')}</p>
        )}

        <Button type="submit" disabled={loading || (venuesLoading && !isEditing)}>
          {loading ? tCommon('saving') : isEditing ? tCommon('save') : t('createEvent')}
        </Button>
      </form>
    </Form>
  );
}
