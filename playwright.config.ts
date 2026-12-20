import { defineConfig } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  // No retries: a payment test that only passes the second time is a problem to look at
  retries: 0,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }], ['./reporters/SummaryReporter.ts']],
  use: {
    // A trace saves the request headers, and they carry the Stripe key
    trace: 'off',
  },
  projects: [
    { name: 'payments', testDir: './tests/payments' },
    { name: 'customers', testDir: './tests/customers' },
    { name: 'refunds', testDir: './tests/refunds' },
  ],
});
