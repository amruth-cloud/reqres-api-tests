import { test, expect } from '@playwright/test';
import { ReqresClient } from '@src/clients/reqresClient';
import { buildRegisterPayload, buildRandomEmail } from '@src/utils/testData';

/**
 * LEVEL 2 - NEGATIVE / EDGE CASES
 * Goal: prove the API fails predictably. This is where most real
 * bugs live - not in the happy path.
 */
test.describe('Negative cases', () => {
  let client: ReqresClient;

  test.beforeAll(async () => {
    client = await ReqresClient.create();
  });

  test.afterAll(async () => {
    await client.dispose();
  });

  test('GET /api/users/999 (non-existent id) returns 404', async () => {
    const res = await client.getUser(999);
    expect(res.status()).toBe(404);

    const body = await res.json();
    expect(body).toEqual({});
  });

  test('GET /api/users?page=0 handles out-of-range page gracefully', async () => {
    const res = await client.listUsers(0);
    expect(res.status()).toBe(200);
    const body = await res.json();
    // Document actual behavior rather than assume: reqres returns page 1's shape
    // even for page=0. Assert total_pages is still a sane number.
    expect(body.total_pages).toBeGreaterThanOrEqual(1);
  });

  test('POST /api/register without password returns 400 with error message', async () => {
    const res = await client.register({ email: 'sydney@fife', password: '' } as any);
    expect(res.status()).toBe(400);

    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  test('POST /api/register with unregistered email returns 400', async () => {
    const res = await client.register({ email: buildRandomEmail(), password: 'pistol' });
    expect(res.status()).toBe(400);
  });

  test('POST /api/login with known-good creds succeeds and returns a token', async () => {
    const res = await client.login(buildRegisterPayload());
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token).toBeTruthy();
  });

  test('POST /api/login missing password returns 400 with descriptive error', async () => {
    const res = await client.login({ email: 'eve.holt@reqres.in', password: '' } as any);
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/password/i);
  });

  test('malformed JSON body is rejected or handled predictably', async () => {
    // Playwright's `data` option serializes objects for us; to simulate a
    // truly malformed body we send a raw string that isn't valid JSON.
    const res = await client.rawPost('/api/users', '{"name": "broken",');
    // reqres may be lenient - run this once, observe the REAL status,
    // then tighten this assertion to the exact code instead of a range.
    expect([201, 400]).toContain(res.status());
  });
});
