import { APIResponse, expect } from '@playwright/test';

/**
 * Asserts a response has the expected status - but special-cases a 429
 * with a clear, actionable message instead of letting the test fail on
 * some unrelated downstream assertion (e.g. a value mismatch) that's
 * actually just a symptom of hitting the rate limit.
 *
 * Confirmed 2026-07-14: this project's Free tier allows 250 requests/day,
 * shared across ALL endpoints (classic + Collections). A full `npm test`
 * run alone burns 40+ of those, so repeated runs during active
 * development exhaust it fast. If you see this error, either wait for
 * the daily reset or run a narrower script (e.g. `npm run test:collections`)
 * instead of the full suite while iterating.
 */
export async function expectStatus(res: APIResponse, expectedStatus: number, context: string): Promise<void> {
  if (res.status() === 429) {
    const body = await res.json().catch(() => ({} as Record<string, unknown>));
    throw new Error(
      `Rate limited (429) while ${context}. reqres.in Free tier allows 250 requests/day per project.` +
        (body.remaining !== undefined ? ` Remaining: ${body.remaining}.` : '') +
        (body.resets_in ? ` Resets in: ${body.resets_in}.` : '') +
        ` Run a narrower npm script while iterating, or upgrade at ${body.upgrade_url ?? 'https://app.reqres.in/upgrade'}.`,
    );
  }
  expect(res.status(), context).toBe(expectedStatus);
}
