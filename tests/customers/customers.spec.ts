import { test, expect } from '../../fixtures';
import { testEmail, testDescription } from '../../helpers/testData';
import {
  CustomerSchema,
  CustomerDeletedSchema,
  CustomerListSchema,
  StripeErrorSchema,
} from '../../schemas/stripe.schemas';

test.describe('Customers', () => {
  const createdCustomerIds: string[] = [];

  test.afterEach(async ({ stripe }) => {
    for (const id of createdCustomerIds.splice(0)) {
      await stripe.deleteCustomer(id).catch(() => {});
    }
  });

  test.describe('POST /v1/customers - Create', () => {

    test('should create a customer with all fields', async ({ stripe }) => {
      const email = testEmail('full');
      const res = await stripe.createCustomer({
        email,
        name: 'Test Customer',
        description: testDescription('full customer'),
        phone: '+15555550100',
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      createdCustomerIds.push(body.id);

      const parsed = CustomerSchema.safeParse(body);
      expect(parsed.success, `Schema validation failed: ${JSON.stringify(parsed.error)}`).toBe(true);

      expect(body.email).toBe(email);
      expect(body.name).toBe('Test Customer');
      expect(body.livemode).toBe(false);
    });

    test('should create a customer with email only', async ({ stripe }) => {
      const email = testEmail('minimal');
      const res = await stripe.createCustomer({ email });

      expect(res.status()).toBe(200);
      const body = await res.json();
      createdCustomerIds.push(body.id);
      expect(body.email).toBe(email);
      expect(body.id).toMatch(/^cus_/);
    });

    test('should fail with invalid email format', async ({ stripe }) => {
      const res = await stripe.createCustomer({ email: 'not-an-email' });
      expect(res.status()).toBe(400);
      const body = await res.json();

      const parsed = StripeErrorSchema.safeParse(body);
      expect(parsed.success).toBe(true);
      expect(body.error.param).toBe('email');
    });

  });

  test.describe('GET /v1/customers/:id - Retrieve', () => {

    test('should retrieve a customer by id', async ({ stripe }) => {
      const createRes = await stripe.createCustomer({ email: testEmail('retrieve') });
      const created = await createRes.json();
      createdCustomerIds.push(created.id);

      const res = await stripe.getCustomer(created.id);
      expect(res.status()).toBe(200);
      const body = await res.json();

      expect(body.id).toBe(created.id);
      expect(body.email).toBe(created.email);
    });

    test('should return 404 for non-existent customer', async ({ stripe }) => {
      const res = await stripe.getCustomer('cus_nonexistent_12345');
      expect(res.status()).toBe(404);
      expect((await res.json()).error.code).toBe('resource_missing');
    });

  });

  test.describe('POST /v1/customers/:id - Update', () => {

    test('should update customer email', async ({ stripe }) => {
      const createRes = await stripe.createCustomer({ email: testEmail('update') });
      const created = await createRes.json();
      createdCustomerIds.push(created.id);

      const newEmail = testEmail('updated');
      const res = await stripe.updateCustomer(created.id, { email: newEmail });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.email).toBe(newEmail);
      expect(body.id).toBe(created.id);
    });

    test('should update customer name and description', async ({ stripe }) => {
      const createRes = await stripe.createCustomer({ email: testEmail('update-name') });
      const created = await createRes.json();
      createdCustomerIds.push(created.id);

      const res = await stripe.updateCustomer(created.id, {
        name: 'Updated Name',
        description: 'Updated via automated test',
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.name).toBe('Updated Name');
      expect(body.description).toBe('Updated via automated test');
      expect(body.email).toBe(created.email);
    });

  });

  test.describe('DELETE /v1/customers/:id - Delete', () => {

    test('should delete a customer and confirm deletion', async ({ stripe }) => {
      const createRes = await stripe.createCustomer({ email: testEmail('delete') });
      const created = await createRes.json();
      createdCustomerIds.push(created.id);

      const deleteRes = await stripe.deleteCustomer(created.id);
      expect(deleteRes.status()).toBe(200);
      const body = await deleteRes.json();

      const parsed = CustomerDeletedSchema.safeParse(body);
      expect(parsed.success).toBe(true);
      expect(body.deleted).toBe(true);
      expect(body.id).toBe(created.id);
    });

    test('should return deleted:true when retrieving a deleted customer', async ({ stripe }) => {
      const createRes = await stripe.createCustomer({ email: testEmail('delete-check') });
      const created = await createRes.json();
      createdCustomerIds.push(created.id);

      await stripe.deleteCustomer(created.id);

      const getRes = await stripe.getCustomer(created.id);
      expect(getRes.status()).toBe(200);
      const body = await getRes.json();
      expect(body.deleted).toBe(true);
    });

  });

  test.describe('GET /v1/customers - List', () => {

    test('should list customers and validate schema', async ({ stripe }) => {
      const created = await (await stripe.createCustomer({ email: testEmail('list') })).json();
      createdCustomerIds.push(created.id);

      const res = await stripe.listCustomers(3);
      expect(res.status()).toBe(200);
      const body = await res.json();

      const parsed = CustomerListSchema.safeParse(body);
      expect(parsed.success, `Schema validation failed: ${JSON.stringify(parsed.error)}`).toBe(true);
      expect(body.data.length).toBeGreaterThanOrEqual(1);
      expect(body.data.length).toBeLessThanOrEqual(3);
    });

  });

});
