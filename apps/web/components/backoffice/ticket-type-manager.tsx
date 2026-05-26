'use client';

import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2, Plus, Pencil, Trash2, X } from 'lucide-react';
import {
  CREATE_TICKET_TYPE_MUTATION,
  UPDATE_TICKET_TYPE_MUTATION,
  DELETE_TICKET_TYPE_MUTATION,
} from '@zeny/api-client';
import { Button, Input } from '@zeny/ui';
import { createTicketTypeSchema, type CreateTicketTypeInput } from '@/lib/backoffice/validation/schemas';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { ConfirmDialog } from './confirm-dialog';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

interface TicketTypeManagerProps {
  readonly eventId: string;
  readonly ticketTypes: TicketType[];
  readonly onRefresh: () => void;
}

type FormMode = 'closed' | 'create' | 'edit';

const CURRENCY_OPTIONS = ['EUR', 'USD', 'GBP'] as const;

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
// Component
// ---------------------------------------------------------------------------

export function TicketTypeManager({
  eventId,
  ticketTypes,
  onRefresh,
}: TicketTypeManagerProps) {
  const t = useTranslations('tickets');
  const addToast = useToastStore((s) => s.addToast);

  const [formMode, setFormMode] = useState<FormMode>('closed');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketType | null>(null);

  const form = useForm<CreateTicketTypeInput>({
    resolver: zodResolver(createTicketTypeSchema),
    defaultValues: {
      name: '',
      price: 0,
      currency: 'EUR',
      quantity: 1,
      saleStart: undefined,
      saleEnd: undefined,
    },
  });

  const [createTicketType, { loading: createLoading }] = useMutation(
    CREATE_TICKET_TYPE_MUTATION,
    {
      onCompleted: () => {
        addToast({ type: 'success', message: t('createSuccess'), duration: 5000 });
        form.reset();
        setFormMode('closed');
        onRefresh();
      },
      onError: (err) => {
        addToast({ type: 'error', message: err.message });
      },
    },
  );

  const [updateTicketType, { loading: updateLoading }] = useMutation(
    UPDATE_TICKET_TYPE_MUTATION,
    {
      onCompleted: () => {
        addToast({ type: 'success', message: t('updateSuccess'), duration: 5000 });
        form.reset();
        setFormMode('closed');
        setEditingId(null);
        onRefresh();
      },
      onError: (err) => {
        addToast({ type: 'error', message: err.message });
      },
    },
  );

  const [deleteTicketType, { loading: deleteLoading }] = useMutation(
    DELETE_TICKET_TYPE_MUTATION,
    {
      onCompleted: () => {
        addToast({ type: 'success', message: t('deleteSuccess'), duration: 5000 });
        setDeleteTarget(null);
        onRefresh();
      },
      onError: (err) => {
        addToast({ type: 'error', message: err.message });
        setDeleteTarget(null);
      },
    },
  );

  const isSaving = createLoading || updateLoading;

  const openCreateForm = () => {
    form.reset({
      name: '',
      price: 0,
      currency: 'EUR',
      quantity: 1,
      saleStart: undefined,
      saleEnd: undefined,
    });
    setEditingId(null);
    setFormMode('create');
  };

  const openEditForm = (tt: TicketType) => {
    form.reset({
      name: tt.name,
      price: tt.price,
      currency: tt.currency as CreateTicketTypeInput['currency'],
      quantity: tt.quantity,
      saleStart: tt.saleStart ?? undefined,
      saleEnd: tt.saleEnd ?? undefined,
    });
    setEditingId(tt.id);
    setFormMode('edit');
  };

  const closeForm = () => {
    form.reset();
    setFormMode('closed');
    setEditingId(null);
  };

  const onSubmit = (values: CreateTicketTypeInput) => {
    const input = {
      name: values.name,
      price: values.price,
      currency: values.currency,
      quantity: values.quantity,
      saleStart: values.saleStart || null,
      saleEnd: values.saleEnd || null,
    };

    if (formMode === 'create') {
      void createTicketType({ variables: { eventId, input } });
    } else if (formMode === 'edit' && editingId) {
      void updateTicketType({ variables: { id: editingId, input } });
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    void deleteTicketType({ variables: { id: deleteTarget.id } });
  };

  return (
    <section aria-labelledby="ticket-types-heading" className="rounded-lg border border-border">
      {/* Header */}
      <div className="px-4 py-3 bg-background-surface rounded-t-lg flex items-center justify-between">
        <h2 id="ticket-types-heading" className="text-sm font-semibold text-foreground">
          {t('ticketTypes')}
        </h2>
        {formMode === 'closed' && (
          <Button
            variant="outline"
            size="sm"
            onClick={openCreateForm}
            aria-label={t('createTicketType')}
          >
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            {t('createTicketType')}
          </Button>
        )}
      </div>

      {/* Create/Edit form */}
      {formMode !== 'closed' && (
        <div className="px-4 py-4 border-b border-border bg-background-surface/50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">
              {formMode === 'create' ? t('createTicketType') : t('editTicketType')}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-foreground-secondary hover:text-foreground"
              aria-label={t('closeForm')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tt-name"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.nameLabel')}
                  </label>
                  <Input
                    id="tt-name"
                    placeholder={t('form.namePlaceholder')}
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
                    htmlFor="tt-quantity"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.quantityLabel')}
                  </label>
                  <Input
                    id="tt-quantity"
                    type="number"
                    min={1}
                    placeholder={t('form.quantityPlaceholder')}
                    disabled={isSaving}
                    {...form.register('quantity', { valueAsNumber: true })}
                  />
                  {form.formState.errors.quantity && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.quantity.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tt-price"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.priceLabel')}
                  </label>
                  <Input
                    id="tt-price"
                    type="number"
                    min={0}
                    placeholder={t('form.pricePlaceholder')}
                    disabled={isSaving}
                    {...form.register('price', { valueAsNumber: true })}
                  />
                  {form.formState.errors.price && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.price.message}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="tt-currency"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.currencyLabel')}
                  </label>
                  <select
                    id="tt-currency"
                    disabled={isSaving}
                    className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                    {...form.register('currency')}
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tt-sale-start"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.saleStartLabel')}
                  </label>
                  <Input
                    id="tt-sale-start"
                    type="datetime-local"
                    disabled={isSaving}
                    {...form.register('saleStart')}
                  />
                  {form.formState.errors.saleStart && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.saleStart.message}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="tt-sale-end"
                    className="block text-xs font-medium text-foreground-secondary mb-1"
                  >
                    {t('form.saleEndLabel')}
                  </label>
                  <Input
                    id="tt-sale-end"
                    type="datetime-local"
                    disabled={isSaving}
                    {...form.register('saleEnd')}
                  />
                  {form.formState.errors.saleEnd && (
                    <p className="text-xs text-destructive mt-1">
                      {form.formState.errors.saleEnd.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={isSaving}>
                  {isSaving && (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" aria-hidden="true" />
                  )}
                  {formMode === 'create' ? t('createTicketType') : t('editTicketType')}
                </Button>
              </div>
            </form>
          </FormProvider>
        </div>
      )}

      {/* Ticket types list */}
      {ticketTypes.length === 0 ? (
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          No ticket types configured.
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.name')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.price')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.quantity')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.sold')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.remaining')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.saleStart')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.saleEnd')}
              </th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                {t('columns.actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {ticketTypes.map((tt) => (
              <tr key={tt.id} className="hover:bg-background-surface/50">
                <td className="px-4 py-3 font-medium text-foreground">{tt.name}</td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {formatPrice(tt.price, tt.currency)}
                </td>
                <td className="px-4 py-3 text-foreground-secondary">{tt.quantity}</td>
                <td className="px-4 py-3 text-foreground-secondary">{tt.soldCount}</td>
                <td className="px-4 py-3 text-foreground-secondary">{tt.available}</td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {tt.saleStart ? new Date(tt.saleStart).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3 text-foreground-secondary">
                  {tt.saleEnd ? new Date(tt.saleEnd).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(tt)}
                      className="text-primary hover:text-primary/80 text-xs inline-flex items-center gap-1"
                      aria-label={t('editTicketTypeWithName', { name: tt.name })}
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      {t('editTicketType')}
                    </button>
                    {tt.soldCount > 0 ? (
                      <span
                        className="text-xs text-foreground-secondary italic"
                        title={t('cannotDeleteSold')}
                      >
                        <Trash2 className="h-3 w-3 inline opacity-40" aria-hidden="true" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tt)}
                        className="text-destructive hover:text-destructive/80 text-xs inline-flex items-center gap-1"
                        aria-label={`Delete ${tt.name}`}
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t('deleteConfirmTitle')}
        description={t('deleteConfirmDescription')}
        confirmLabel={t('deleteTicketType')}
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
      />
    </section>
  );
}
