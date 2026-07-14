import { test, expect } from '@playwright/test';
import { CollectionsClient } from '@src/clients/collectionsClient';
import { buildProductPayload } from '@src/utils/testData';
import { env } from '@src/config/env';

/**
 * LEVEL 5 - AUTH & AUTHORIZATION
 * Goal: don't just test "does auth work" - test that permission
 * boundaries are enforced. A read-only key must not be able to write.
 *
 * PREREQUISITE: same Project/collection as level 4, plus a
 * REQRES_PUBLIC_KEY (browser-safe, read-only key) from app.reqres.in > API Keys.
 */
test.describe('Auth & authorization boundaries', () => {
  test.skip(!env.manageKey || !env.publicKey, 'Need both REQRES_MANAGE_KEY and REQRES_PUBLIC_KEY set. See README.');

  test('missing x-api-key is rejected with 401', async ({ request }) => {
    const res = await request.get(`${env.appUrl}/api/collections/${env.collectionName}/records`, {
      headers: { 'Content-Type': 'application/json' }, // deliberately no x-api-key
    });
    expect(res.status()).toBe(401);
  });

  test('invalid x-api-key is rejected with 403', async ({ request }) => {
    const res = await request.get(`${env.appUrl}/api/collections/${env.collectionName}/records`, {
      headers: { 'x-api-key': 'not_a_real_key_123' },
    });
    expect(res.status()).toBe(403);
  });

  test('public (read-only) key CAN read', async () => {
    const client = await CollectionsClient.create('read');
    const res = await client.list();
    expect(res.status()).toBe(200);
    await client.dispose();
  });

  test('public (read-only) key CANNOT write (least privilege enforced)', async () => {
    const client = await CollectionsClient.create('read');
    const res = await client.create(buildProductPayload());
    expect(res.status()).toBe(403);
    await client.dispose();
  });

  test('manage key CAN write', async () => {
    const client = await CollectionsClient.create('manage');
    const res = await client.create(buildProductPayload());
    expect(res.status()).toBe(201);
    const body = await res.json();
    await client.delete(body.data.id); // cleanup - record is wrapped under body.data
    await client.dispose();
  });
});
