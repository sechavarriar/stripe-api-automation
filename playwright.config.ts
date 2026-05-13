import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 4,
  fullyParallel: true,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['allure-playwright', { outputFolder: 'allure-results' }],
    ['./reporters/SummaryReporter.ts'],
  ],
  use: {
    baseURL: process.env.STRIPE_BASE_URL ?? 'https://api.stripe.com',
    extraHTTPHeaders: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Stripe-Version': '2024-04-10',
    },
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'payments',
      testMatch: 'tests/payments/**/*.spec.ts',
    },
    {
      name: 'customers',
      testMatch: 'tests/customers/**/*.spec.ts',
    },
    {
      name: 'refunds',
      testMatch: 'tests/refunds/**/*.spec.ts',
    },
  ],
});
