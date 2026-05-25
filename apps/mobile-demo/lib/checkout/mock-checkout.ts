interface MockWebhookInput {
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
}

export function buildMockStripeWebhookPayload(input: MockWebhookInput) {
  return {
    id: `evt_demo_${input.orderId}`,
    object: 'event',
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: input.paymentId,
        object: 'payment_intent',
        amount: input.amount,
        currency: input.currency.toLowerCase(),
        status: 'succeeded',
        metadata: {
          order_id: input.orderId,
        },
      },
    },
  };
}

export async function confirmMockCheckout(input: MockWebhookInput & { webhookUrl: string }): Promise<void> {
  const response = await fetch(input.webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(buildMockStripeWebhookPayload(input)),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `Mock checkout webhook failed with HTTP ${response.status}`);
  }
}
