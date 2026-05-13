import { test as base, APIRequestContext } from '@playwright/test';
import { StripeClient } from '@helpers/StripeClient';

type StripeFixtures = {
  stripe: StripeClient;
  apiContext: APIRequestContext;
};

/**
 * Extended test fixtures providing a ready-to-use StripeClient.
 * Use `stripe` in your tests instead of raw `request` for typed API calls.
 */
export const test = base.extend<StripeFixtures>({
  apiContext: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      baseURL: process.env.STRIPE_BASE_URL ?? 'https://api.stripe.com',
      extraHTTPHeaders: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Stripe-Version': '2024-04-10',
      },
    });
    await use(context);
    await context.dispose();
  },

  stripe: async ({ apiContext }, use) => {
    await use(new StripeClient(apiContext));
  },
});

export { expect } from '@playwright/test';
