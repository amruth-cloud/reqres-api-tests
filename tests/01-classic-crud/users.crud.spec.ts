import { test, expect } from '@playwright/test';
import { ReqresClient } from '@src/clients/reqresClient';
import { buildUserPayload } from '@src/utils/testData';

/**
 * LEVEL 1 - CLASSIC CRUD
 * Goal: exercise every CRUD verb against the classic /api/users
 * endpoints and assert status codes + response shape.
 *
 * NOTE: these endpoints are simulated - POST/PUT/PATCH/DELETE return
 * a plausible response but do NOT persist. That's fine for this level;
 * persistence is tested in 04-collections-crud against your real Project.
 */
test.describe('Classic CRUD: /api/users', () => {
  let client: ReqresClient;

  test.beforeAll(async () => {
    client = await ReqresClient.create();
  });

  test.afterAll(async () => {
    await client.dispose();
  });

  test('CREATE - POST /api/users returns 201 with echoed fields', async () => {
    const payload = buildUserPayload();
    const res = await client.createUser(payload);
    expect(res.status()).toBe(201);

    const body = await res.json();
    expect(body.name).toBe(payload.name);
    expect(body.job).toBe(payload.job);
    expect(body.id).toBeTruthy();
    expect(body.createdAt).toBeTruthy();
  });

  test('READ (list) - GET /api/users?page=2 returns paginated data', async () => {
    const res = await client.listUsers(2);
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.page).toBe(2);
    expect(body.data.length).toBeGreaterThan(0);
  });

  test('READ (single) - GET /api/users/2 returns one user', async () => {
    const res = await client.getUser(2);
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.data.id).toBe(2);
    expect(body.data).toHaveProperty('email');
  });

  test('UPDATE (PUT) - full replace returns 200 with updatedAt', async () => {
    const payload = buildUserPayload({ job: 'Senior QA Lead' });
    const res = await client.updateUser(2, payload, 'PUT');
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.job).toBe('Senior QA Lead');
    expect(body.updatedAt).toBeTruthy();
  });

  test('UPDATE (PATCH) - partial update returns 200', async () => {
    const res = await client.updateUser(2, { job: 'QA Architect' }, 'PATCH');
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.job).toBe('QA Architect');
  });

  test('DELETE - returns 204 with empty body', async () => {
    const res = await client.deleteUser(2);
    expect(res.status()).toBe(204);

    const body = await res.body();
    expect(body.length).toBe(0);
  });
});
