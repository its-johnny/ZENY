'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { Button } from '@zeny/ui';

interface CheckoutFormProps {
  orderId: string;
}

export function CheckoutForm({ orderId }: CheckoutFormProps) {
  const t = useTranslations('purchase');
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMessage(null);

    const returnUrl = `${window.location.origin}/purchase/${orderId}/confirmation`;

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: 'if_required',
    });

    if (error) {
      // Display payment-method errors (card declined, etc.) without leaking
      // anything else. The user stays on this screen and can retry.
      const message =
        error.type === 'card_error' || error.type === 'validation_error'
          ? error.message ?? t('errorPayment')
          : t('errorGeneric');
      setErrorMessage(message);
      setSubmitting(false);
      return;
    }

    // Stripe accepted the payment without redirecting. The webhook will
    // confirm the order server-side; the confirmation page polls until
    // the status flips to "paid".
    router.replace(`/purchase/${orderId}/confirmation`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />

      {errorMessage && (
        <div role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      <Button type="submit" size="lg" disabled={!stripe || submitting} className="w-full">
        {submitting ? t('processing') : t('payNow')}
      </Button>

      <p className="text-xs text-foreground-secondary text-center">{t('securePayment')}</p>
    </form>
  );
}
