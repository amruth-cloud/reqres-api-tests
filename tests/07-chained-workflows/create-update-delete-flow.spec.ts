import { test, expect } from '@playwright/test';
import { CollectionsClient } from '@src/clients/collectionsClient';
import { buildProductPayload, uniqueSuffix } from '@src/utils/testData';
import { expectStatus } from '@src/utils/assertions';
import { env } from '@src/config/env';

/**
 * LEVEL 7 - CHAINED / END-TO-END WORKFLOWS
 * Goal: model a realistic multi-step user journey in ONE test,
 * carrying state (the created id) between steps, and verifying the
 * resource's full lifecycle rather than each verb in isolation.
 *
 * This is the pattern you'll reuse for real work: "create an order,
 * apply a discount, confirm it recalculates the total, cancel it,
 * confirm it's void" - same shape, different domain.
 *
 * RATE LIMIT - confirmed 2026-07-14: this project's Free tier allows only
 * 250 requests/day, shared across every endpoint. `expectStatus` turns a
 * 429 into a clear, actionable failure instead of a confusing value
 * mismatch several lines later.
 */
test.describe('End-to-end lifecycle: product record', () => {
  test.skip(!env.manageKey, 'REQRES_MANAGE_KEY not set. See README.');

  test('full lifecycle: create -> read -> update -> verify -> delete -> verify gone', async () => {
    const client = await CollectionsClient.create('manage');

    // A fixed name here is dangerous against a REAL, persistent collection:
    // if a previous run of this test failed before its delete step, a
    // stale record with the same name would still be sitting there, and
    // `.find()` below could match that old one instead of this run's.
    // A unique-per-run name makes that whole class of bug impossible.
    const recordName = `Lifecycle Widget ${uniqueSuffix()}`;
    let recordId: string | number | undefined;
    let isDeleted = false;

    try {
      await test.step('create the record', async () => {
        const createRes = await client.create(buildProductPayload({ name: recordName, price: 10 }));
        await expectStatus(createRes, 201, 'creating the lifecycle record');
      });

      // Re-fetch the list to get the id, simulating a real workflow where
      // you don't always have the id handed to you directly.
      await test.step('locate the newly created record via list', async () => {
        const listRes = await client.list();
        await expectStatus(listRes, 200, 'listing records to locate the new one');
        const body = await listRes.json();
        const match = body.data.find((r: { id: string | number; data: { name: string } }) => r.data.name === recordName);
        expect(match).toBeTruthy();
        recordId = match.id;
      });

      await test.step('update price and verify it recalculated/persisted', async () => {
        const updateRes = await client.update(recordId!, { price: 25 });
        await expectStatus(updateRes, 200, 'patching the lifecycle record price');
        // PATCH only echoes the patched fields, not the full record - verify via fresh GET.

        const readRes = await client.getById(recordId!);
        await expectStatus(readRes, 200, 'reading the record back after patching');
        const body = await readRes.json();
        expect(body.data.data.price).toBe(25);
      });

      await test.step('delete the record', async () => {
        const delRes = await client.delete(recordId!);
        if (delRes.status() === 429) {
          await expectStatus(delRes, 200, 'deleting the lifecycle record'); // throws the clear rate-limit error
        }
        expect([200, 204]).toContain(delRes.status());
        isDeleted = true;
      });

      await test.step('verify it no longer exists', async () => {
        const readRes = await client.getById(recordId!);
        await expectStatus(readRes, 404, 'confirming the lifecycle record is gone');
      });
    } finally {
      // Safety net: if an assertion above threw partway through (before the
      // delete step ran), don't leave an orphan record for the next run to
      // trip over the way the hardcoded-name version of this test did.
      if (recordId && !isDeleted) {
        await client.delete(recordId).catch(() => {});
      }
      await client.dispose();
    }
  });
});
