import { test, expect } from '@playwright/test';
import { CollectionsClient } from '@src/clients/collectionsClient';
import { CollectionRecordResponseSchema, CollectionListResponseSchema } from '@src/schemas/reqresSchemas';
import { buildProductPayload } from '@src/utils/testData';
import { expectStatus } from '@src/utils/assertions';
import { env } from '@src/config/env';

/**
 * LEVEL 4 - COLLECTIONS CRUD (REAL PERSISTENCE)
 * Goal: prove writes actually persist and reads reflect them - the
 * thing classic /api/users can't test since it's a stateless mock.
 *
 * PREREQUISITE: a Project at app.reqres.in with a collection named
 * REQRES_COLLECTION_NAME (default "products") and REQRES_MANAGE_KEY set.
 * Skipped automatically if no key is present.
 *
 * RESPONSE SHAPE - verified against the live API, not assumed:
 * POST and GET (single) wrap the record one level deeper than you'd
 * expect: { "data": { id, ..., data: { <your fields> } } }
 * PATCH returns a thinner shape: { "data": { <patched fields only> }, "updatedAt": "..." }
 * GET (list) wraps an array of the same full record shape: { "data": [ {...}, ... ] }
 *
 * RATE LIMIT - confirmed 2026-07-14: this project's Free tier allows only
 * 250 requests/day, shared across every endpoint. `expectStatus` (rather
 * than a bare `expect(res.status())`) is used throughout so a 429 fails
 * with a clear, actionable message instead of a confusing downstream
 * value mismatch. If tests in this file start failing with a "Rate
 * limited" error, stop running the full suite repeatedly and either wait
 * for the daily reset or use a narrower npm script while iterating.
 */
test.describe('Collections CRUD: real persistence', () => {
  // CRITICAL: these tests share `createdId` across test() blocks. With
  // fullyParallel:true (see playwright.config.ts), Playwright may run
  // tests from this file in DIFFERENT worker processes, which do NOT
  // share JS memory - createdId would be undefined in a later test even
  // though an earlier one set it. `serial` mode pins this describe block
  // to one worker, in declaration order, so state carries over correctly.
  test.describe.configure({ mode: 'serial' });

  test.skip(!env.manageKey, 'REQRES_MANAGE_KEY not set - create a Project + collection first. See README.');

  let client: CollectionsClient;
  let createdId: string | number;

  test.beforeAll(async () => {
    client = await CollectionsClient.create('manage');
  });

  test.afterAll(async () => {
    // Clean up so repeated test runs don't accumulate junk records
    if (createdId) {
      await client.delete(createdId).catch(() => {});
    }
    await client.dispose();
  });

  test('CREATE - POST creates a record and returns it wrapped under data.data', async () => {
    const payload = buildProductPayload();
    const res = await client.create(payload);
    await expectStatus(res, 201, 'creating a product record');

    const body = await res.json();
    const parsed = CollectionRecordResponseSchema.safeParse(body);
    expect(parsed.success, JSON.stringify(parsed.success ? null : parsed.error.issues)).toBe(true);
    expect(body.data.data.name).toBe(payload.name);

    createdId = body.data.id;
  });

  test('READ - GET by id returns the exact record just created', async () => {
    const res = await client.getById(createdId);
    await expectStatus(res, 200, 'reading the created record by id');

    const body = await res.json();
    expect(body.data.id).toBe(createdId);
  });

  test('READ - GET list includes the created record', async () => {
    const res = await client.list();
    await expectStatus(res, 200, 'listing records');

    const body = await res.json();
    const parsed = CollectionListResponseSchema.safeParse(body);
    expect(parsed.success, JSON.stringify(parsed.success ? null : parsed.error.issues)).toBe(true);

    const ids = body.data.map((r: { id: string | number }) => r.id);
    expect(ids).toContain(createdId);
  });

  test('UPDATE - PATCH persists the change on a subsequent read', async () => {
    const updatePayload = { price: 999.99 };
    const patchRes = await client.update(createdId, updatePayload);
    await expectStatus(patchRes, 200, 'patching the record price');
    // Note: the PATCH response itself only echoes { data: {price: 999.99}, updatedAt }
    // - not the full record - so we verify persistence via a fresh GET instead.

    const readRes = await client.getById(createdId);
    await expectStatus(readRes, 200, 'reading the record back after patching');
    const body = await readRes.json();
    expect(body.data.data.price).toBe(999.99);
  });

  test('DELETE - record is actually gone on next read (404)', async () => {
    const delRes = await client.delete(createdId);
    if (delRes.status() === 429) {
      await expectStatus(delRes, 200, 'deleting the record'); // throws the clear rate-limit error
    }
    expect([200, 204]).toContain(delRes.status());

    const readRes = await client.getById(createdId);
    await expectStatus(readRes, 404, 'confirming the record is gone after delete');

    createdId = ''; // prevent afterAll double-delete
  });
});
