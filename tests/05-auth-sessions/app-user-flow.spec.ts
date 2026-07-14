import { test, expect } from '@playwright/test';
import { AppUserSessionClient } from '@src/clients/appUserSessionClient';
import { env } from '@src/config/env';

/**
 * Tests the app-user session flow (distinct from the manage/public
 * x-api-key model): login -> verify -> Bearer-scoped reads.
 *
 * PREREQUISITE: invite an app user in the console first
 * (Dashboard > App users > Invite) and set REQRES_APP_USER_EMAIL.
 * reqres.in's real flow sends a magic link by email; if your account
 * doesn't expose the token directly in the login response, you may
 * need to grab it from the console's "Logs" view instead - check the
 * actual login response shape once you run this, since it wasn't
 * fully visible from the dashboard alone.
 */
test.describe('App-user session flow', () => {
  test.skip(!env.manageKey || !env.appUserEmail, 'Set REQRES_MANAGE_KEY and REQRES_APP_USER_EMAIL. See README.');

  test('login -> verify -> Bearer session can read own collection data', async () => {
    const client = await AppUserSessionClient.create();

    const loginRes = await client.login(env.appUserEmail);
    expect(loginRes.status()).toBe(200);
    const loginBody = await loginRes.json();
    expect(loginBody.token).toBeTruthy();

    const verifyRes = await client.verify(loginBody.token);
    expect(verifyRes.status()).toBe(200);
    const verifyBody = await verifyRes.json();
    expect(verifyBody.session_token).toBeTruthy();

    const listRes = await client.listOwnRecords(verifyBody.session_token);
    expect(listRes.status()).toBe(200);
    const listBody = await listRes.json();
    expect(Array.isArray(listBody.data)).toBe(true);

    await client.dispose();
  });

  test('an invalid magic-link token is rejected at verify', async () => {
    const client = await AppUserSessionClient.create();
    const res = await client.verify('not_a_real_token');
    expect([400, 401]).toContain(res.status());
    await client.dispose();
  });

  test('an invalid session token is rejected on collection read', async () => {
    const client = await AppUserSessionClient.create();
    const res = await client.listOwnRecords('not_a_real_session_token');
    expect([401, 403]).toContain(res.status());
    await client.dispose();
  });
});
