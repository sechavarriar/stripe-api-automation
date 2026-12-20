# Stripe API automation

[![Stripe API Tests](https://github.com/sechavarriar/stripe-api-automation/actions/workflows/stripe-tests.yml/badge.svg)](https://github.com/sechavarriar/stripe-api-automation/actions/workflows/stripe-tests.yml)

**38 API tests that check how Stripe takes, declines and refunds payments, run every day against the real Stripe test mode.**

The focus is on what can go wrong with money: declined cards, 3D Secure, a payment sent twice, a refund larger than the payment or made twice.

**[See the last run](https://github.com/sechavarriar/stripe-api-automation/actions/workflows/stripe-tests.yml) · [Contact me on LinkedIn](https://www.linkedin.com/in/sechavarriar/)**

## What the tests cover

![The life of a payment, as the tests check it](docs/images/payment-lifecycle.svg)

| Area | Tests | Examples |
|---|---|---|
| Payments | 19 | Four currencies, declined, expired and 3D Secure cards, idempotency, cancel |
| Customers | 10 | Create, read, update, delete and list, with invalid data |
| Refunds | 9 | Full and partial, with a reason, too large, a second refund |

Some of the cases that matter most in a payment system:

- **A declined card does not lose the payment.** Stripe answers `402`, and the payment goes back to waiting for another card.
- **A request sent twice charges once.** The same idempotency key returns the same payment, and reusing it with another amount is rejected.
- **Money cannot be refunded twice**, or more than was paid.
- **A card that needs 3D Secure waits for the shopper** instead of being charged.

Each response is also checked against a schema with Zod, so a field that changes type or disappears fails the test.

## What this project shows

- **Tests strict enough to catch a real problem.** Error cases check the exact Stripe error code, not only the status, and successful ones check the data that came back.
- **Safe with real keys.** The tests refuse to run with a live key, the CI publishes only a summary without keys, and the tests delete the customers they create and cancel the payments they leave open.
- **Runs every day.** The CI runs the suite daily, so a change in the API shows up before it reaches a release.

**Built with:** Playwright (API testing) · TypeScript · Zod · GitHub Actions

## Run it

You need Node.js 24 and a free Stripe account. Use a **test** key from the [Stripe dashboard](https://dashboard.stripe.com/test/apikeys).

```bash
git clone https://github.com/sechavarriar/stripe-api-automation
cd stripe-api-automation
npm ci
cp .env.example .env   # add your test key here
npm test
```

| Command | Runs |
|---|---|
| `npm test` | All the tests |
| `npm run test:payments` | Only payments (also `test:customers`, `test:refunds`) |
| `npm run typecheck` | The TypeScript check |
| `npm run test:report` | Opens the HTML report |

In GitHub, the tests need a repository secret called `STRIPE_SECRET_KEY` with a test key. A run without it, such as a pull request from Dependabot, skips the tests with a warning.

## Project structure

```
tests/        payments, customers and refunds
helpers/      Stripe client and test data
schemas/      Zod schemas of the responses
fixtures/     the stripe fixture, which checks that the key is a test key
reporters/    writes a summary of the run
```

## Related projects

- [mobile-automation](https://github.com/sechavarriar/mobile-automation): Android app tests with Appium, Cucumber and an AI workflow
- [playwright-ai-reporter](https://github.com/sechavarriar/playwright-ai-reporter): an AI explains why a Playwright test failed
