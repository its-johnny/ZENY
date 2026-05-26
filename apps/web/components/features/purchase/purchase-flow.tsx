'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import {
  CONFIRM_DEMO_ORDER_MUTATION,
  EVENT_QUERY,
  EVENT_TICKET_TYPES_QUERY,
  PURCHASE_TICKETS_MUTATION,
} from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { ArrowLeft, LogIn } from 'lucide-react';
import { useAuthStore } from '@/lib/auth/token-store';
import { useApiHealthStore } from '@/lib/api/health-store';
import { CheckoutForm } from './checkout-form';

interface TicketType {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  available: number;
  saleStart: string | null;
  saleEnd: string | null;
}

interface EventTicketTypesData {
  eventTicketTypes: TicketType[];
}

interface PurchaseOrder {
  id: string;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'expired';
  clientSecret: string | null;
}

interface PurchaseResult {
  purchaseTickets: PurchaseOrder;
}

interface ConfirmDemoOrderResult {
  confirmDemoOrder: { id: string; status: string };
}

const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';
const stripePromise = STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null;

function isOnSale(tt: TicketType): boolean {
  const now = Date.now();
  if (tt.saleStart && new Date(tt.saleStart).getTime() > now) return false;
  if (tt.saleEnd && new Date(tt.saleEnd).getTime() < now) return false;
  return tt.available > 0;
}

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toFixed(2)} ${currency}`;
}

function isDemoCheckoutDisabledError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const message = err.message.toLowerCase();
  if (message.includes('demo checkout is disabled') || message.includes('demo_disabled')) {
    return true;
  }
  if (
    'graphQLErrors' in err &&
    Array.isArray((err as { graphQLErrors: { message?: string }[] }).graphQLErrors)
  ) {
    return (err as { graphQLErrors: { message?: string }[] }).graphQLErrors.some((e) => {
      const graphQlMessage = (e.message ?? '').toLowerCase();
      return (
        graphQlMessage.includes('demo checkout is disabled') ||
        graphQlMessage.includes('demo_disabled')
      );
    });
  }
  return false;
}

type ConfirmDemoOrderFn = (options: {
  variables: { orderId: string };
}) => Promise<{ data?: ConfirmDemoOrderResult | null }>;

async function confirmDemoPurchase(
  confirmDemoOrder: ConfirmDemoOrderFn,
  orderId: string,
  t: ReturnType<typeof useTranslations<'purchase'>>,
) {
  try {
    const { data: confirmData } = await confirmDemoOrder({
      variables: { orderId },
    });
    if (confirmData?.confirmDemoOrder?.status?.toLowerCase() !== 'paid') {
      throw new Error(t('errorGeneric'));
    }
  } catch (err) {
    if (isDemoCheckoutDisabledError(err)) {
      throw new Error(t('errorDemoDisabled'));
    }
    throw err;
  }
}

interface PurchaseFlowProps {
  eventId: string;
}

export function PurchaseFlow({ eventId }: PurchaseFlowProps) {
  const t = useTranslations('purchase');
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const authReady = useAuthStore((state) => state.authReady);
  const isAuthenticated = !!accessToken;

  const [step, setStep] = useState<'select' | 'pay'>('select');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [order, setOrder] = useState<PurchaseOrder | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: eventData } = useQuery(EVENT_QUERY, { variables: { id: eventId } });
  const { data, loading } = useQuery<EventTicketTypesData>(EVENT_TICKET_TYPES_QUERY, {
    variables: { eventId },
  });
  const [purchase] = useMutation<PurchaseResult>(PURCHASE_TICKETS_MUTATION);
  const [confirmDemoOrder] = useMutation<ConfirmDemoOrderResult>(CONFIRM_DEMO_ORDER_MUTATION);
  const demoCheckoutUi = useApiHealthStore((state) => state.capabilities.demoCheckout);

  const ticketTypes = data?.eventTicketTypes ?? [];

  const { totalCents, totalQty, currency } = useMemo(() => {
    let cents = 0;
    let qty = 0;
    let cur = 'EUR';
    ticketTypes.forEach((tt: TicketType) => {
      const q = quantities[tt.id] ?? 0;
      cents += tt.price * q;
      qty += q;
      if (q > 0) cur = tt.currency;
    });
    return { totalCents: cents, totalQty: qty, currency: cur };
  }, [quantities, ticketTypes]);

  const onCheckout = async () => {
    setError(null);
    setSubmitting(true);

    try {
      const items = Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([ticketTypeId, q]) => ({ ticketTypeId, quantity: q }));

      const { data: result } = await purchase({
        variables: { input: { eventId, items } },
      });

      const placed = result?.purchaseTickets;
      if (!placed) throw new Error('No order returned from server');

      // Free orders are auto-paid by the backend.
      if (placed.totalAmount === 0 || placed.status.toLowerCase() === 'paid') {
        router.replace(`/purchase/${placed.id}/confirmation`);
        return;
      }

      if (placed.clientSecret) {
        if (!stripePromise) {
          throw new Error(t('stripeNotConfigured'));
        }
        setOrder(placed);
        setStep('pay');
        return;
      }

      // Pending order without clientSecret: backend is in demo mode.
      await confirmDemoPurchase(confirmDemoOrder, placed.id, t);
      router.replace(`/purchase/${placed.id}/confirmation`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="py-16 text-center text-foreground-secondary">
        {t('loading')}
      </div>
    );
  }

  if (ticketTypes.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-foreground-secondary mb-4">{t('noTicketsAvailable')}</p>
        <Button variant="outline" asChild>
          <Link href={`/events/${eventId}`}>{t('backToEvent')}</Link>
        </Button>
      </div>
    );
  }

  if (step === 'pay' && order && stripePromise) {
    return (
      <div>
        <Button variant="ghost" size="sm" onClick={() => setStep('select')} className="mb-6 -ml-2">
          <ArrowLeft className="h-4 w-4 mr-1" aria-hidden="true" />
          {t('backToSelection')}
        </Button>
        <h1 className="text-2xl font-bold mb-2">{t('payTitle')}</h1>
        <p className="text-foreground-secondary mb-6">
          {formatPrice(order.totalAmount, order.currency)} — {t('orderSummary', { count: totalQty })}
        </p>
        <Elements
          stripe={stripePromise}
          options={{
            clientSecret: order.clientSecret ?? undefined,
            appearance: { theme: 'stripe' },
          }}
        >
          <CheckoutForm orderId={order.id} />
        </Elements>
      </div>
    );
  }

  const eventTitle = (eventData as { event?: { title: string } } | undefined)?.event?.title;
  const checkoutLabel = demoCheckoutUi ? t('confirmDemoCheckout') : t('continueToPayment');

  return (
    <div>
      <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
        <Link href={`/events/${eventId}`} className="flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('backToEvent')}
        </Link>
      </Button>

      {eventTitle && <h1 className="text-2xl font-bold mb-2">{eventTitle}</h1>}
      <p className="text-foreground-secondary mb-6">{t('selectTickets')}</p>

      <ul className="space-y-3 mb-8" aria-label={t('availableTicketTypes')}>
        {ticketTypes.map((tt: TicketType) => {
          const sellable = isOnSale(tt);
          const qty = quantities[tt.id] ?? 0;
          const max = Math.min(tt.available, 10);

          return (
            <li
              key={tt.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background-card p-4"
            >
              <div className="flex-1">
                <h2 className="font-semibold text-foreground">{tt.name}</h2>
                {tt.description && (
                  <p className="text-sm text-foreground-secondary mt-1">{tt.description}</p>
                )}
                <p className="font-semibold text-primary mt-2">
                  {formatPrice(tt.price, tt.currency)}
                </p>
                {sellable ? (
                  <p className="text-xs text-success mt-1">
                    {t('availableCount', { count: tt.available })}
                  </p>
                ) : (
                  <p className="text-xs text-destructive mt-1 font-semibold">{t('soldOut')}</p>
                )}
              </div>

              <div className="flex items-center gap-2" role="group" aria-label={tt.name}>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    setQuantities((prev) => ({ ...prev, [tt.id]: Math.max(0, qty - 1) }))
                  }
                  disabled={qty === 0 || !sellable}
                  aria-label={t('decrease', { name: tt.name })}
                >
                  −
                </Button>
                <span
                  className="w-8 text-center font-semibold"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {qty}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    setQuantities((prev) => ({ ...prev, [tt.id]: Math.min(max, qty + 1) }))
                  }
                  disabled={qty >= max || !sellable}
                  aria-label={t('increase', { name: tt.name })}
                >
                  +
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      {error && (
        <div role="alert" className="mb-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 sm:-mx-6 border-t border-border bg-background px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        {!authReady ? (
          <div
            role="status"
            aria-live="polite"
            className="h-10 w-full animate-pulse rounded-md bg-foreground/5"
          >
            <span className="sr-only">{t('loading')}</span>
          </div>
        ) : !isAuthenticated ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full">
            <div className="flex items-center gap-2 text-foreground-secondary">
              <LogIn className="h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="text-sm">{t('loginRequired')}</p>
            </div>
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/login?next=/events/${eventId}/purchase`}>{t('loginBtn')}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={`/register?next=/events/${eventId}/purchase`}>{t('registerBtn')}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="text-sm text-foreground-secondary">
                {t('total', { count: totalQty })}
              </p>
              <p className="text-2xl font-bold">{formatPrice(totalCents, currency)}</p>
            </div>
            <Button size="lg" onClick={onCheckout} disabled={totalQty === 0 || submitting}>
              {submitting ? t('processing') : checkoutLabel}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
