'use client';

import { useState, useCallback, useMemo } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { ADMIN_EVENT_ORDERS_QUERY, CANCEL_TICKET_MUTATION } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import { ConfirmDialog } from './confirm-dialog';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface TicketNode {
  id: string;
  status: string;
  ticketType: { name: string };
}

interface OrderNode {
  id: string;
  status: string;
  totalAmount: number;
  currency: string;
  tickets: TicketNode[];
  user: { email: string };
  insertedAt: string;
}

interface OrderEdge {
  node: OrderNode;
  cursor: string;
}

interface OrdersData {
  eventOrders: {
    edges: OrderEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface OrderListProps {
  readonly eventId: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
  PAID: 'bg-green-500/20 text-green-600 border-green-500/30',
  FAILED: 'bg-red-500/20 text-red-600 border-red-500/30',
  REFUNDED: 'bg-blue-500/20 text-blue-600 border-blue-500/30',
  EXPIRED: 'bg-muted text-foreground-secondary border-border',
};

const TICKET_STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
  ACTIVE: 'bg-green-500/20 text-green-600 border-green-500/30',
  USED: 'bg-blue-500/20 text-blue-600 border-blue-500/30',
  CANCELLED: 'bg-red-500/20 text-red-600 border-red-500/30',
  REFUNDED: 'bg-muted text-foreground-secondary border-border',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatAmount(cents: number, currency: string): string {
  const amount = cents / 100;
  const symbols: Record<string, string> = { EUR: '€', USD: '$', GBP: '£' };
  const symbol = symbols[currency] ?? '€';
  return `${symbol}${amount.toFixed(2)}`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function OrderList({ eventId }: OrderListProps) {
  const t = useTranslations('tickets.orders');
  const tTickets = useTranslations('tickets');
  const tCommon = useTranslations('common');
  const addToast = useToastStore((s) => s.addToast);

  const [cancelTarget, setCancelTarget] = useState<TicketNode | null>(null);

  const { data, loading, fetchMore, refetch } = useQuery<OrdersData>(
    ADMIN_EVENT_ORDERS_QUERY,
    {
      variables: { eventId, first: PAGE_SIZE },
      skip: !eventId,
    },
  );

  const orders: OrderNode[] = useMemo(
    () => data?.eventOrders?.edges?.map((e) => e.node) ?? [],
    [data],
  );

  const pageInfo = data?.eventOrders?.pageInfo;

  const handleLoadMore = useCallback(() => {
    if (!pageInfo?.endCursor) return;
    void fetchMore({
      variables: { after: pageInfo.endCursor },
      // Append the new page instead of replacing the current one. Without an
      // explicit merge, fetchMore would overwrite the visible list.
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult?.eventOrders) return prev;
        return {
          eventOrders: {
            ...fetchMoreResult.eventOrders,
            edges: [...(prev.eventOrders?.edges ?? []), ...fetchMoreResult.eventOrders.edges],
          },
        };
      },
    });
  }, [pageInfo, fetchMore]);

  const [cancelTicket, { loading: cancelLoading }] = useMutation(CANCEL_TICKET_MUTATION, {
    onCompleted: () => {
      addToast({
        type: 'success',
        message: tTickets('detail.cancelSuccess'),
        duration: 5000,
      });
      setCancelTarget(null);
      void refetch();
    },
    onError: (err) => {
      addToast({ type: 'error', message: err.message });
      setCancelTarget(null);
    },
  });

  const handleCancelConfirm = () => {
    if (!cancelTarget) return;
    void cancelTicket({ variables: { id: cancelTarget.id } });
  };

  return (
    <section aria-labelledby="orders-heading" className="rounded-lg border border-border">
      {/* Header */}
      <div className="px-4 py-3 bg-background-surface rounded-t-lg">
        <h2 id="orders-heading" className="text-sm font-semibold text-foreground">
          {t('title')}
        </h2>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="px-4 py-6 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-foreground-secondary" aria-hidden="true" />
          <span className="ml-2 text-sm text-foreground-secondary">Loading orders…</span>
        </div>
      )}

      {/* Empty state */}
      {!loading && orders.length === 0 && (
        <p className="px-4 py-4 text-sm text-foreground-secondary">
          {t('noOrders')}
        </p>
      )}

      {/* Orders table */}
      {!loading && orders.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-background-surface">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('columns.buyer')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('columns.ticketType')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('columns.quantity')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('columns.status')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('columns.amount')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {t('columns.date')}
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-foreground-secondary">
                    {tCommon('actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-background-surface/50">
                    <td className="px-4 py-3 text-foreground">
                      {order.user?.email ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-foreground-secondary">
                      {order.tickets
                        .map((ticket) => ticket.ticketType?.name)
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-foreground-secondary">
                      {order.tickets.length}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={[
                          'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
                          STATUS_BADGE[order.status] ?? STATUS_BADGE['PENDING'],
                        ].join(' ')}
                      >
                        {t(`status.${order.status.toLowerCase()}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground-secondary">
                      {formatAmount(order.totalAmount, order.currency)}
                    </td>
                    <td className="px-4 py-3 text-foreground-secondary">
                      {new Date(order.insertedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        {order.tickets.map((ticket) => (
                          <div key={ticket.id} className="flex items-center gap-2">
                            <span
                              className={[
                                'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border',
                                TICKET_STATUS_BADGE[ticket.status] ?? TICKET_STATUS_BADGE['PENDING'],
                              ].join(' ')}
                            >
                              {tTickets(`status.${ticket.status.toLowerCase()}`)}
                            </span>
                            {(ticket.status === 'ACTIVE' || ticket.status === 'PENDING') && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(ticket)}
                                className="text-destructive hover:text-destructive/80 text-[10px]"
                                aria-label={tTickets('detail.cancelTicketWithId', {
                                  id: ticket.id.slice(0, 8),
                                })}
                              >
                                {tTickets('detail.cancelTicket')}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Load more */}
          {pageInfo?.hasNextPage && (
            <div className="px-4 py-3 border-t border-border">
              <Button variant="outline" size="sm" onClick={handleLoadMore} aria-label={tCommon('loadMore')}>
                {tCommon('loadMore')}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Cancel ticket confirmation dialog */}
      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title={tTickets('detail.cancelConfirmTitle')}
        description={tTickets('detail.cancelConfirmDescription')}
        confirmLabel={tTickets('detail.cancelTicket')}
        variant="destructive"
        onConfirm={handleCancelConfirm}
        loading={cancelLoading}
      />
    </section>
  );
}
