import { describe, expect, it } from '@jest/globals';
import { buildMockStripeWebhookPayload } from '../../lib/checkout/mock-checkout';

describe('buildMockStripeWebhookPayload', () => {
  it('builds the server-backed Stripe mock webhook payload for a paid order', () => {
    const payload = buildMockStripeWebhookPayload({
      orderId: 'order_123',
      paymentId: 'pi_demo_123',
      amount: 4200,
      currency: 'EUR',
    });

    expect(payload.type).toBe('payment_intent.succeeded');
    expect(payload.data.object.id).toBe('pi_demo_123');
    expect(payload.data.object.metadata.order_id).toBe('order_123');
    expect(payload.data.object.amount).toBe(4200);
    expect(payload.data.object.currency).toBe('eur');
  });
});
