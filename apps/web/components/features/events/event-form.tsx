'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@apollo/client/react';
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

const eventSchema = z
  .object({
    title: z.string().min(2, 'Title must be at least 2 characters').max(200),
    description: z.string().max(2000).optional(),
    category: z.string().max(100).optional(),
    tags: z.string().optional(),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    venueId: z.string().min(1, 'Venue is required'),
  })
  .refine((data) => new Date(data.startDate) < new Date(data.endDate), {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

type EventFormData = z.infer<typeof eventSchema>;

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
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isEditing = !!event;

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
    onCompleted: (data) => {
      setSaved(true);
      setServerError(null);
      onSuccess?.(data.createEvent.id);
    },
    onError: (error) => {
      setServerError(error.message || 'Failed to create event');
    },
  });

  const [updateEvent, { loading: updating }] = useMutation(UPDATE_EVENT_MUTATION, {
    onCompleted: () => {
      setSaved(true);
      setServerError(null);
      setTimeout(() => setSaved(false), 3000);
    },
    onError: (error) => {
      setServerError(error.message || 'Failed to update event');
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
          id: event.id,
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
          input: {
            companyId,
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
              <FormLabel>Event Title</FormLabel>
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
              <FormLabel>Description</FormLabel>
              <FormControl>
                <textarea
                  {...field}
                  placeholder="Describe your event…"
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
                <FormLabel>Category</FormLabel>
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
                <FormLabel>Tags</FormLabel>
                <FormControl>
                  <Input placeholder="festival, outdoor, family" {...field} />
                </FormControl>
                <p className="text-xs text-muted-foreground">Separate tags with commas</p>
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
                <FormLabel>Start Date & Time</FormLabel>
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
                <FormLabel>End Date & Time</FormLabel>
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
              <FormLabel>Venue</FormLabel>
              <FormControl>
                <select
                  {...field}
                  disabled={venuesLoading}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">
                    {venuesLoading ? 'Loading venues…' : 'Select a venue'}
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
                  No venues found. Create a venue for this company before creating an event.
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        {serverError && <p className="text-sm text-destructive" role="alert">{serverError}</p>}
        {saved && isEditing && (
          /* text-success uses --success CSS var: WCAG AA on dark bg (43.4) */
          <p className="text-sm text-success" role="status">Changes saved successfully.</p>
        )}

        <Button type="submit" disabled={loading || (venuesLoading && !isEditing)}>
          {loading ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Event'}
        </Button>
      </form>
    </Form>
  );
}
