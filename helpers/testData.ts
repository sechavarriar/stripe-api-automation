/**
 * Stripe test card numbers
 * https://docs.stripe.com/testing#cards
 */
export const TestCards = {
  SUCCESS: 'pm_card_visa',
  DECLINED: 'pm_card_visa_chargeDeclined',
  INSUFFICIENT_FUNDS: 'pm_card_visa_chargeDeclinedInsufficientFunds',
  EXPIRED: 'pm_card_visa_chargeDeclinedExpiredCard',
  INCORRECT_CVC: 'pm_card_visa_chargeDeclinedIncorrectCvc',
  REQUIRES_AUTH: 'pm_card_authenticationRequired',
  DISPUTE: 'pm_card_createDispute',
} as const;

/**
 * Stripe test amounts (in cents)
 */
export const TestAmounts = {
  SMALL: 500,        // $5.00
  STANDARD: 2000,    // $20.00
  LARGE: 100000,     // $1,000.00
  MAX_REFUND: 99900, // $999.00
} as const;

/**
 * Supported currencies for payment tests
 */
export const Currencies = ['usd', 'eur', 'gbp', 'cad'] as const;
export type Currency = typeof Currencies[number];

/**
 * Generate a unique test email to avoid conflicts between runs
 */
export function testEmail(prefix = 'test'): string {
  return `${prefix}+${Date.now()}@example.com`;
}

/**
 * Generate a random description for test traceability
 */
export function testDescription(label: string): string {
  return `[Automated Test] ${label} - ${new Date().toISOString()}`;
}
