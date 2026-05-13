import { z } from 'zod';

// ─── SHARED ───────────────────────────────────────────────────────────────────

export const StripeErrorSchema = z.object({
  error: z.object({
    type: z.string(),
    code: z.string().optional(),
    message: z.string(),
    param: z.string().optional(),
    decline_code: z.string().optional(),
  }),
});

// ─── PAYMENT INTENT ───────────────────────────────────────────────────────────

export const PaymentIntentSchema = z.object({
  id: z.string().startsWith('pi_'),
  object: z.literal('payment_intent'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  status: z.enum([
    'requires_payment_method',
    'requires_confirmation',
    'requires_action',
    'processing',
    'requires_capture',
    'canceled',
    'succeeded',
  ]),
  client_secret: z.string(),
  created: z.number(),
  description: z.string().nullable().optional(),
  livemode: z.literal(false), // always false in test mode
});

export const PaymentIntentListSchema = z.object({
  object: z.literal('list'),
  data: z.array(PaymentIntentSchema),
  has_more: z.boolean(),
  url: z.string(),
});

export type PaymentIntent = z.infer<typeof PaymentIntentSchema>;

// ─── CUSTOMER ─────────────────────────────────────────────────────────────────

export const CustomerSchema = z.object({
  id: z.string().startsWith('cus_'),
  object: z.literal('customer'),
  email: z.string().email().nullable(),
  name: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  created: z.number(),
  livemode: z.literal(false),
});

export const CustomerDeletedSchema = z.object({
  id: z.string().startsWith('cus_'),
  object: z.literal('customer'),
  deleted: z.literal(true),
});

export const CustomerListSchema = z.object({
  object: z.literal('list'),
  data: z.array(CustomerSchema),
  has_more: z.boolean(),
  url: z.string(),
});

export type Customer = z.infer<typeof CustomerSchema>;

// ─── REFUND ───────────────────────────────────────────────────────────────────

export const RefundSchema = z.object({
  id: z.string().startsWith('re_'),
  object: z.literal('refund'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  payment_intent: z.string().startsWith('pi_'),
  status: z.enum(['pending', 'succeeded', 'failed', 'canceled']),
  reason: z.enum(['duplicate', 'fraudulent', 'requested_by_customer']).nullable().optional(),
  created: z.number(),
});

export type Refund = z.infer<typeof RefundSchema>;

// ─── PAYMENT METHOD ───────────────────────────────────────────────────────────

export const PaymentMethodSchema = z.object({
  id: z.string().startsWith('pm_'),
  object: z.literal('payment_method'),
  type: z.literal('card'),
  card: z.object({
    brand: z.string(),
    last4: z.string().length(4),
    exp_month: z.number(),
    exp_year: z.number(),
    funding: z.string(),
  }),
  created: z.number(),
  livemode: z.literal(false),
});

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
