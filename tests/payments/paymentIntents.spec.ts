import { test, expect } from '../../fixtures';
import { TestCards, TestAmounts, Currencies, testDescription } from '../../helpers/testData';
import {
  PaymentIntentSchema,
  PaymentIntentListSchema,
  StripeErrorSchema,
} from '../../schemas/stripe.schemas';

test.describe('Payment Intents', () => {
  const createdPiIds: string[] = [];

  test.afterEach(async ({ stripe }) => {
    for (const id of createdPiIds.splice(0)) {
      await stripe.cancelPaymentIntent(id).catch(() => {});
    }
  });

  test.describe('POST /v1/payment_intents - Create', () => {

    test('should create a payment intent with valid params', async ({ stripe }) => {
      const res = await stripe.createPaymentIntent({
        amount: TestAmounts.STANDARD,
        currency: 'usd',
        description: testDescription('create payment intent'),
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      createdPiIds.push(body.id);

      const parsed = PaymentIntentSchema.safeParse(body);
      expect(parsed.success, `Schema validation failed: ${JSON.stringify(parsed.error)}`).toBe(true);

      expect(body.amount).toBe(TestAmounts.STANDARD);
      expect(body.currency).toBe('usd');
      expect(body.status).toBe('requires_payment_method');
      expect(body.livemode).toBe(false);
    });

    test('should fail when amount is zero', async ({ stripe }) => {
      const res = await stripe.createPaymentIntent({ amount: 0, currency: 'usd' });
      expect(res.status()).toBe(400);
      const body = await res.json();

      const parsed = StripeErrorSchema.safeParse(body);
      expect(parsed.success).toBe(true);
      expect(body.error.type).toBe('invalid_request_error');
    });

    test('should fail when currency is invalid', async ({ stripe }) => {
      const res = await stripe.createPaymentIntent({ amount: 1000, currency: 'xyz' });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.error.type).toBe('invalid_request_error');
    });

    test('should fail without authorization', async ({ playwright }) => {
      const unauthCtx = await playwright.request.newContext({
        baseURL: 'https://api.stripe.com',
        extraHTTPHeaders: { Authorization: 'Bearer sk_test_invalid_key' },
      });
      const body = new URLSearchParams({ amount: '1000', currency: 'usd' });
      const res = await unauthCtx.post('/v1/payment_intents', { data: body.toString() });
      expect(res.status()).toBe(401);
      await unauthCtx.dispose();
    });

    test('should return the same payment intent for a duplicate idempotency key', async ({ stripe }) => {
      const key = `idem-pi-${Date.now()}`;

      const res1 = await stripe.createPaymentIntent({ amount: 1000, currency: 'usd', idempotencyKey: key });
      const body1 = await res1.json();
      createdPiIds.push(body1.id);

      const res2 = await stripe.createPaymentIntent({ amount: 1000, currency: 'usd', idempotencyKey: key });
      const body2 = await res2.json();

      expect(res1.status()).toBe(200);
      expect(res2.status()).toBe(200);
      expect(body2.id).toBe(body1.id);
    });

    for (const currency of Currencies) {
      test(`should create a payment intent in ${currency.toUpperCase()}`, async ({ stripe }) => {
        const res = await stripe.createPaymentIntent({ amount: 1000, currency });
        expect(res.status()).toBe(200);
        const body = await res.json();
        createdPiIds.push(body.id);
        expect(body.currency).toBe(currency);
        expect(body.status).toBe('requires_payment_method');
      });
    }

  });

  test.describe('GET /v1/payment_intents/:id - Retrieve', () => {

    test('should retrieve an existing payment intent by id', async ({ stripe }) => {
      const createRes = await stripe.createPaymentIntent({ amount: 3000, currency: 'usd' });
      const created = await createRes.json();
      createdPiIds.push(created.id);

      const res = await stripe.getPaymentIntent(created.id);
      expect(res.status()).toBe(200);
      const body = await res.json();

      expect(body.id).toBe(created.id);
      expect(body.amount).toBe(3000);

      const parsed = PaymentIntentSchema.safeParse(body);
      expect(parsed.success).toBe(true);
    });

    test('should return 404 for non-existent payment intent', async ({ stripe }) => {
      const res = await stripe.getPaymentIntent('pi_nonexistent_id_12345');
      expect(res.status()).toBe(404);
    });

  });

  test.describe('POST /v1/payment_intents/:id/confirm - Confirm', () => {

    test('should confirm a payment intent with a valid test card', async ({ stripe }) => {
      const piRes = await stripe.createPaymentIntent({ amount: 2000, currency: 'usd' });
      const pi = await piRes.json();
      createdPiIds.push(pi.id);

      const confirmRes = await stripe.confirmPaymentIntent(pi.id, TestCards.SUCCESS);
      expect(confirmRes.status()).toBe(200);
      const body = await confirmRes.json();

      expect(body.status).toBe('succeeded');
    });

    test('should fail confirmation with a declined card', async ({ stripe }) => {
      const piRes = await stripe.createPaymentIntent({ amount: 2000, currency: 'usd' });
      const pi = await piRes.json();
      createdPiIds.push(pi.id);

      const confirmRes = await stripe.confirmPaymentIntent(pi.id, TestCards.DECLINED);
      const body = await confirmRes.json();

      expect(body.error?.code).toBe('card_declined');
    });

    test('should fail confirmation with insufficient funds card', async ({ stripe }) => {
      const piRes = await stripe.createPaymentIntent({ amount: 2000, currency: 'usd' });
      const pi = await piRes.json();
      createdPiIds.push(pi.id);

      const confirmRes = await stripe.confirmPaymentIntent(pi.id, TestCards.INSUFFICIENT_FUNDS);
      const body = await confirmRes.json();

      expect(body.error?.decline_code).toBe('insufficient_funds');
    });

  });

  test.describe('POST /v1/payment_intents/:id/cancel - Cancel', () => {

    test('should cancel a payment intent in requires_payment_method status', async ({ stripe }) => {
      const piRes = await stripe.createPaymentIntent({ amount: 5000, currency: 'usd' });
      const pi = await piRes.json();
      createdPiIds.push(pi.id);

      const cancelRes = await stripe.cancelPaymentIntent(pi.id);
      expect(cancelRes.status()).toBe(200);
      const body = await cancelRes.json();

      expect(body.status).toBe('canceled');
    });

  });

  test.describe('GET /v1/payment_intents - List', () => {

    test('should list payment intents and match schema', async ({ stripe }) => {
      const res = await stripe.listPaymentIntents(5);
      expect(res.status()).toBe(200);
      const body = await res.json();

      const parsed = PaymentIntentListSchema.safeParse(body);
      expect(parsed.success, `Schema validation failed: ${JSON.stringify(parsed.error)}`).toBe(true);
      expect(body.data.length).toBeLessThanOrEqual(5);
    });

  });

});
