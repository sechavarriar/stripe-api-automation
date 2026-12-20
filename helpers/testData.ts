// Stripe test payment methods: https://docs.stripe.com/testing#cards
export const TestCards = {
  SUCCESS: 'pm_card_visa',
  DECLINED: 'pm_card_visa_chargeDeclined',
  INSUFFICIENT_FUNDS: 'pm_card_visa_chargeDeclinedInsufficientFunds',
  EXPIRED: 'pm_card_chargeDeclinedExpiredCard',
  REQUIRES_AUTH: 'pm_card_authenticationRequired',
} as const;

// In cents
export const STANDARD_AMOUNT = 2000;

export const Currencies = ['usd', 'eur', 'gbp', 'cad'] as const;

// A unique email, so that runs do not share customers
export function testEmail(prefix = 'test'): string {
  return `${prefix}+${crypto.randomUUID()}@example.com`;
}

export function testDescription(label: string): string {
  return `[Automated test] ${label}`;
}
