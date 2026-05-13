import { APIRequestContext } from '@playwright/test';

/**
 * StripeClient wraps Playwright's APIRequestContext to provide
 * typed, reusable methods for all Stripe API endpoints used in tests.
 */
export class StripeClient {
  constructor(private request: APIRequestContext) {}

  // ─── PAYMENT INTENTS ──────────────────────────────────────────────────────

  async createPaymentIntent(params: {
    amount: number;
    currency: string;
    payment_method?: string;
    confirm?: boolean;
    description?: string;
    idempotencyKey?: string;
  }) {
    const body = new URLSearchParams();
    body.append('amount', String(params.amount));
    body.append('currency', params.currency);
    body.append('automatic_payment_methods[enabled]', 'true');
    body.append('automatic_payment_methods[allow_redirects]', 'never');
    if (params.payment_method) body.append('payment_method', params.payment_method);
    if (params.confirm !== undefined) body.append('confirm', String(params.confirm));
    if (params.description) body.append('description', params.description);

    const options: Parameters<typeof this.request.post>[1] = { data: body.toString() };
    if (params.idempotencyKey) options.headers = { 'Idempotency-Key': params.idempotencyKey };

    return this.request.post('/v1/payment_intents', options);
  }

  async getPaymentIntent(id: string) {
    return this.request.get(`/v1/payment_intents/${id}`);
  }

  async cancelPaymentIntent(id: string) {
    return this.request.post(`/v1/payment_intents/${id}/cancel`);
  }

  async confirmPaymentIntent(id: string, payment_method: string) {
    const body = new URLSearchParams({ payment_method });
    return this.request.post(`/v1/payment_intents/${id}/confirm`, { data: body.toString() });
  }

  async listPaymentIntents(limit = 10) {
    return this.request.get(`/v1/payment_intents?limit=${limit}`);
  }

  // ─── CUSTOMERS ────────────────────────────────────────────────────────────

  async createCustomer(params: {
    email: string;
    name?: string;
    description?: string;
    phone?: string;
  }) {
    const body = new URLSearchParams();
    body.append('email', params.email);
    if (params.name) body.append('name', params.name);
    if (params.description) body.append('description', params.description);
    if (params.phone) body.append('phone', params.phone);

    return this.request.post('/v1/customers', { data: body.toString() });
  }

  async getCustomer(id: string) {
    return this.request.get(`/v1/customers/${id}`);
  }

  async updateCustomer(id: string, params: Partial<{ email: string; name: string; description: string }>) {
    const body = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) body.append(k, v); });
    return this.request.post(`/v1/customers/${id}`, { data: body.toString() });
  }

  async deleteCustomer(id: string) {
    return this.request.delete(`/v1/customers/${id}`);
  }

  async listCustomers(limit = 10) {
    return this.request.get(`/v1/customers?limit=${limit}`);
  }

  // ─── REFUNDS ──────────────────────────────────────────────────────────────

  async createRefund(params: {
    payment_intent: string;
    amount?: number;
    reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer';
  }) {
    const body = new URLSearchParams();
    body.append('payment_intent', params.payment_intent);
    if (params.amount) body.append('amount', String(params.amount));
    if (params.reason) body.append('reason', params.reason);

    return this.request.post('/v1/refunds', { data: body.toString() });
  }

  async getRefund(id: string) {
    return this.request.get(`/v1/refunds/${id}`);
  }

  async listRefunds(payment_intent: string) {
    return this.request.get(`/v1/refunds?payment_intent=${payment_intent}`);
  }

  // ─── PAYMENT METHODS ──────────────────────────────────────────────────────

  async createPaymentMethod(type: 'card', cardNumber = '4242424242424242') {
    const body = new URLSearchParams();
    body.append('type', type);
    body.append('card[number]', cardNumber);
    body.append('card[exp_month]', '12');
    body.append('card[exp_year]', '2030');
    body.append('card[cvc]', '123');

    return this.request.post('/v1/payment_methods', { data: body.toString() });
  }
}
