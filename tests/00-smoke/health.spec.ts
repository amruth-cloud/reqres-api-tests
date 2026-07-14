import { test, expect } from '@playwright/test';
import { ReqresClient } from '@src/clients/reqresClient';

/**
 * LEVEL 0 - SMOKE
 * Goal: confirm the service is reachable and returns the basic
 * shape you expect, before writing any real assertions.
 */
test.describe('Smoke: service reachability', () => {
  let client: ReqresClient;

  test.beforeAll(async () => {
    client = await ReqresClient.create();
  });

  test.afterAll(async () => {
    await client.dispose();
  });

  test('GET /api/users returns 200', async () => {
    const res = await client.listUsers(1);
    expect(res.status()).toBe(200);
  });

  test('response is valid JSON with a data array', async () => {
    const res = await client.listUsers(1);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });
});
