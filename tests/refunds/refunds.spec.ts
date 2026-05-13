import { test, expect } from '../../fixtures';
import { TestCards, TestAmounts } from '../../helpers/testData';
import { RefundSchema, StripeErrorSchema } from '../../schemas/stripe.schemas';

/**
 * Helper: creates a succeeded PaymentIntent (required for refunds)
 */
async function createSucceededPayment(stripe: any, amount = TestAmounts.STANDARD) {
  const piRes = await stripe.createPaymentIntent({ amount, currency: 'usd' });
  const pi = await piRes.json();

  await stripe.confirmPaymentIntent(pi.id, TestCards.SUCCESS);
  return pi.id;
}

test.describe('Refunds', () => {

  test.describe('POST /v1/refunds - Create', () => {

    test('should create a full refund for a succeeded payment', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe);

      const res = await stripe.createRefund({ payment_intent: paymentIntentId });
      expect(res.status()).toBe(200);
      const body = await res.json();

      const parsed = RefundSchema.safeParse(body);
      expect(parsed.success, `Schema validation failed: ${JSON.stringify(parsed.error)}`).toBe(true);

      expect(body.status).toBe('succeeded');
      expect(body.amount).toBe(TestAmounts.STANDARD);
      expect(body.payment_intent).toBe(paymentIntentId);
    });

    test('should create a partial refund', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe, 5000);

      const partialAmount = 2000;
      const res = await stripe.createRefund({
        payment_intent: paymentIntentId,
        amount: partialAmount,
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.amount).toBe(partialAmount);
      expect(body.status).toBe('succeeded');
    });

    test('should create a refund with reason: requested_by_customer', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe);

      const res = await stripe.createRefund({
        payment_intent: paymentIntentId,
        reason: 'requested_by_customer',
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.reason).toBe('requested_by_customer');
    });

    test('should create a refund with reason: duplicate', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe);

      const res = await stripe.createRefund({
        payment_intent: paymentIntentId,
        reason: 'duplicate',
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.reason).toBe('duplicate');
    });

    test('should fail refund on non-existent payment intent', async ({ stripe }) => {
      const res = await stripe.createRefund({ payment_intent: 'pi_nonexistent_123' });
      expect(res.status()).toBe(404);
    });

    test('should fail when refund amount exceeds payment amount', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe, 1000);

      const res = await stripe.createRefund({
        payment_intent: paymentIntentId,
        amount: 9999999,
      });

      expect(res.status()).toBe(400);
      const body = await res.json();
      const parsed = StripeErrorSchema.safeParse(body);
      expect(parsed.success).toBe(true);
    });

  });

  test.describe('GET /v1/refunds/:id - Retrieve', () => {

    test('should retrieve a refund by id and validate schema', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe);
      const createRes = await stripe.createRefund({ payment_intent: paymentIntentId });
      const created = await createRes.json();

      const res = await stripe.getRefund(created.id);
      expect(res.status()).toBe(200);
      const body = await res.json();

      expect(body.id).toBe(created.id);
      const parsed = RefundSchema.safeParse(body);
      expect(parsed.success).toBe(true);
    });

  });

  test.describe('GET /v1/refunds?payment_intent - List by payment', () => {

    test('should list refunds for a specific payment intent', async ({ stripe }) => {
      const paymentIntentId = await createSucceededPayment(stripe, 3000);
      await stripe.createRefund({ payment_intent: paymentIntentId, amount: 1000 });

      const res = await stripe.listRefunds(paymentIntentId);
      expect(res.status()).toBe(200);
      const body = await res.json();

      expect(body.data.length).toBeGreaterThanOrEqual(1);
      expect(body.data[0].payment_intent).toBe(paymentIntentId);
    });

  });

});
