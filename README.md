# stripe-api-automation

> API test automation framework for Stripe payment flows — built with Playwright, TypeScript, and Zod schema validation.

![CI](https://github.com/sechavarriar/stripe-api-automation/actions/workflows/stripe-tests.yml/badge.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![Playwright](https://img.shields.io/badge/Playwright-1.44-green)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

---

## What this covers

| Domain | Scenarios |
|---|---|
| **Payment Intents** | Create, retrieve, confirm, cancel, list — including declined cards, insufficient funds, idempotency key validation, parameterized multi-currency (USD, EUR, GBP, CAD) |
| **Customers** | Full CRUD — create, retrieve, update, delete, list |
| **Refunds** | Full and partial refunds, refund by reason, exceed-amount validation |

**Total: 34+ automated test scenarios**

---

## Tech stack

- **[Playwright](https://playwright.dev/)** — API testing via `APIRequestContext`
- **[TypeScript](https://www.typescriptlang.org/)** — strict types throughout
- **[Zod](https://zod.dev/)** — runtime schema validation on every API response
- **[Allure](https://allurereport.org/)** — rich test reporting
- **GitHub Actions** — CI on every push + daily scheduled run

---

## Project structure

```
stripe-api-automation/
├── tests/
│   ├── payments/         → PaymentIntent flows (create, confirm, cancel, idempotency, multi-currency)
│   ├── customers/        → Customer CRUD
│   └── refunds/          → Full, partial, and reason-based refunds
├── schemas/
│   └── stripe.schemas.ts → Zod schemas for all Stripe response types
├── helpers/
│   ├── StripeClient.ts   → Typed API client wrapping Playwright's request context
│   └── testData.ts       → Test cards, amounts, currencies, and data generators
├── fixtures/
│   └── index.ts          → Shared `stripe` fixture — no boilerplate in tests
├── reporters/
│   └── SummaryReporter.ts → Custom reporter: generates test-results/summary.md
└── .github/workflows/
    └── stripe-tests.yml  → CI: runs on push, PR, and daily schedule
```

---

## Quick start

### 1. Clone and install

```bash
git clone https://github.com/sechavarriar/stripe-api-automation
cd stripe-api-automation
npm install
```

### 2. Set up your Stripe test key

```bash
cp .env.example .env
```

Edit `.env` and add your key:

```env
STRIPE_SECRET_KEY=sk_test_your_key_here
```

Get a free test key at [dashboard.stripe.com/test/apikeys](https://dashboard.stripe.com/test/apikeys) — no credit card, test mode only.

### 3. Run the tests

```bash
# Run all tests
npm test

# Run a specific domain
npm run test:payments
npm run test:customers
npm run test:refunds

# Open HTML report
npm run test:report
```

---

## Test output

```
Running 34 tests using 4 workers

  ✓ Payment Intents › Create › should create a payment intent with valid params (423ms)
  ✓ Payment Intents › Create › should return the same payment intent for a duplicate idempotency key (387ms)
  ✓ Payment Intents › Create › should create a payment intent in USD (312ms)
  ✓ Payment Intents › Create › should create a payment intent in EUR (298ms)
  ✓ Payment Intents › Create › should create a payment intent in GBP (301ms)
  ✓ Payment Intents › Create › should create a payment intent in CAD (289ms)
  ✓ Payment Intents › Confirm › should confirm with a valid test card (891ms)
  ✓ Payment Intents › Confirm › should fail with a declined card (654ms)
  ✓ Payment Intents › Confirm › should fail with insufficient funds (601ms)
  ✓ Customers › Create › should create a customer with all fields (289ms)
  ✓ Customers › Delete › should delete a customer and confirm deletion (401ms)
  ✓ Refunds › Create › should create a full refund (1.2s)
  ✓ Refunds › Create › should create a partial refund (1.1s)
  ...

  34 passed (9.1s)

📊 Summary saved → test-results/summary.md
   ✅ PASSED — 34/34 tests passed in 9.1s
```

---

## Schema validation

Every API response is validated against a [Zod](https://zod.dev/) schema before assertions run. This catches breaking API changes immediately — not just assertion failures.

```typescript
// Example: PaymentIntent schema
export const PaymentIntentSchema = z.object({
  id: z.string().startsWith('pi_'),
  object: z.literal('payment_intent'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  status: z.enum(['requires_payment_method', 'succeeded', 'canceled', ...]),
  livemode: z.literal(false), // always false in test mode
});

// In tests:
const parsed = PaymentIntentSchema.safeParse(body);
expect(parsed.success, `Schema validation failed: ${JSON.stringify(parsed.error)}`).toBe(true);
```

---

## Idempotency key validation

Tests verify that Stripe correctly deduplicates requests with the same `Idempotency-Key` header — critical for payment reliability in production systems.

```typescript
test('should return the same payment intent for a duplicate idempotency key', async ({ stripe }) => {
  const key = `idem-pi-${Date.now()}`;

  const res1 = await stripe.createPaymentIntent({ amount: 1000, currency: 'usd', idempotencyKey: key });
  const res2 = await stripe.createPaymentIntent({ amount: 1000, currency: 'usd', idempotencyKey: key });

  expect(res1.status()).toBe(200);
  expect(res2.status()).toBe(200);
  expect((await res2.json()).id).toBe((await res1.json()).id);
});
```

---

## Test cards used

| Card | Token | Expected behavior |
|---|---|---|
| Success | `pm_card_visa` | Payment succeeds |
| Declined | `pm_card_visa_chargeDeclined` | `card_declined` error |
| Insufficient funds | `pm_card_visa_chargeDeclinedInsufficientFunds` | `insufficient_funds` error |
| Expired | `pm_card_visa_chargeDeclinedExpiredCard` | `expired_card` error |
| Requires auth | `pm_card_authenticationRequired` | 3D Secure required |

Stripe's predefined test tokens are used instead of raw card numbers — no PCI surface, no blocked requests.

Full list: [stripe.com/docs/testing#cards](https://stripe.com/docs/testing#cards)

---

## Test data cleanup

Every test tracks the resources it creates and removes them in an `afterEach` hook — keeping the Stripe test dashboard clean between runs.

```typescript
const createdCustomerIds: string[] = [];

test.afterEach(async ({ stripe }) => {
  for (const id of createdCustomerIds.splice(0)) {
    await stripe.deleteCustomer(id).catch(() => {});
  }
});
```

---

## CI setup

The GitHub Actions workflow runs automatically on:
- Every push to `main` or `develop`
- Every pull request to `main`
- Daily at 6am UTC (catches unexpected API changes)

### Add your secret

```
Settings → Secrets and variables → Actions → New repository secret
Name:  STRIPE_SECRET_KEY
Value: sk_test_your_key_here
```

### Manual run with suite selection

```
Actions → Stripe API Tests → Run workflow → select suite → Run workflow
```

---

## Related projects

- [playwright-ai-reporter](https://github.com/sechavarriar/playwright-ai-reporter) — AI-powered failure analysis for Playwright test runs

---

## Author

**Santiago Echavarria** — Senior QA Automation Engineer  
6+ years in Fintech and payment gateway environments  
[LinkedIn](https://linkedin.com/in/santiago-echavarria)

---

## License

MIT
