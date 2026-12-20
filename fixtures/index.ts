import { test as base } from '@playwright/test';
import { StripeClient } from '../helpers/StripeClient';

// Stops before the first request when the key is missing or is a live one: these tests create payments
function testKey(): string {
  const key = process.env.STRIPE_SECRET_KEY ?? '';
  if (!/^(sk|rk)_test_/.test(key)) throw new Error('STRIPE_SECRET_KEY must be a Stripe test key (sk_test_...)');
  return key;
}

export const test = base.extend<{ stripe: StripeClient }>({
  // A client that is ready to use in every test
  stripe: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      baseURL: 'https://api.stripe.com',
      extraHTTPHeaders: {
        Authorization: `Bearer ${testKey()}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        // Pinned, so a change in the account settings does not change the responses
        'Stripe-Version': '2024-04-10',
      },
    });
    await use(new StripeClient(context));
    await context.dispose();
  },
});

export { expect } from '@playwright/test';
