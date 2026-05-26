'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { ORDER_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';

interface Order {
  id: string;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'expired';
  eventId: string;
  tickets: { id: string; status: string }[];
}

interface OrderData {
  order: Order | null;
}

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 60_000;

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toFixed(2)} ${currency}`;
}

interface ConfirmationViewProps {
  orderId: string;
}

export function ConfirmationView({ orderId }: ConfirmationViewProps) {
  const t = useTranslations('purchase');
  const [elapsed, setElapsed] = useState(0);

  const { data, refetch, stopPolling } = useQuery<OrderData>(ORDER_QUERY, {
    variables: { id: orderId },
    pollInterval: POLL_INTERVAL_MS,
    notifyOnNetworkStatusChange: true,
  });

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - start), 500);
    return () => clearInterval(id);
  }, []);

  const order = data?.order ?? undefined;
  const status = (order?.status ?? 'pending').toLowerCase();
  const isPaid = status === 'paid';
  const isFailed = status === 'failed' || status === 'expired';
  const timedOut = elapsed >= POLL_TIMEOUT_MS;

  // Stop polling once the order reaches a terminal state so we don't keep
  // hammering the API after the purchase is confirmed (or has failed).
  useEffect(() => {
    if (isPaid || isFailed) {
      stopPolling();
    }
  }, [isPaid, isFailed, stopPolling]);

  if (isPaid) {
    return (
      <div className="text-center" role="status" aria-live="polite">
        <CheckCircle2
          className="mx-auto h-20 w-20 text-success mb-6"
          aria-hidden="true"
        />
        <h1 className="text-3xl font-bold mb-3">{t('confirmedTitle')}</h1>
        <p className="text-foreground-secondary mb-8">{t('confirmedSubtitle')}</p>

        {!!order && (
          <div className="rounded-xl border border-border bg-background-card p-6 mb-8 text-left">
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div>
                <dt className="text-xs text-foreground-secondary uppercase tracking-wide">
                  {t('tickets')}
                </dt>
                <dd className="text-2xl font-bold">{order.tickets.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-foreground-secondary uppercase tracking-wide">
                  {t('totalPaid')}
                </dt>
                <dd className="text-2xl font-bold">
                  {formatPrice(order.totalAmount, order.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-foreground-secondary uppercase tracking-wide">
                  {t('orderId')}
                </dt>
                <dd className="text-sm font-mono mt-2 break-all">{order.id}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild size="lg">
            <Link href="/dashboard">{t('viewMyTickets')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/events">{t('browseMoreEvents')}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isFailed) {
    return (
      <div className="text-center" role="alert">
        <XCircle className="mx-auto h-20 w-20 text-destructive mb-6" aria-hidden="true" />
        <h1 className="text-3xl font-bold mb-3">{t('failedTitle')}</h1>
        <p className="text-foreground-secondary mb-8">{t('failedSubtitle')}</p>
        <Button asChild size="lg">
          <Link href="/events">{t('backToEvents')}</Link>
        </Button>
      </div>
    );
  }

  if (timedOut) {
    return (
      <div className="text-center" role="status" aria-live="polite">
        <AlertCircle className="mx-auto h-20 w-20 text-warning mb-6" aria-hidden="true" />
        <h1 className="text-2xl font-bold mb-3">{t('takingLongerTitle')}</h1>
        <p className="text-foreground-secondary mb-8">{t('takingLongerSubtitle')}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={() => refetch()} size="lg">
            {t('retry')}
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/dashboard">{t('viewMyTickets')}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center" role="status" aria-live="polite">
      <Loader2
        className="mx-auto h-16 w-16 text-primary animate-spin mb-6"
        aria-hidden="true"
      />
      <h1 className="text-2xl font-bold mb-3">{t('confirmingTitle')}</h1>
      <p className="text-foreground-secondary">{t('confirmingSubtitle')}</p>
    </div>
  );
}
