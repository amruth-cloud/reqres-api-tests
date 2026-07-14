/**
 * Simple factories - deliberately dependency-free (no faker) so the
 * framework has zero extra install weight. Swap in @faker-js/faker
 * later if you need richer randomized data.
 */
export function uniqueSuffix(): string {
  return `${Date.now()}_${Math.floor(Math.random() * 10_000)}`;
}

export function buildUserPayload(overrides: Partial<{ name: string; job: string }> = {}) {
  return {
    name: overrides.name ?? `QA Tester ${uniqueSuffix()}`,
    job: overrides.job ?? 'QA Engineer',
  };
}

const CATEGORIES = ['Electronics', 'Stationery', 'Food & Drink'] as const;

export function buildProductPayload(
  overrides: Partial<{ name: string; price: number; category: string; in_stock: boolean }> = {},
) {
  return {
    name: overrides.name ?? `Test Product ${uniqueSuffix()}`,
    price: overrides.price ?? Number((Math.random() * 100).toFixed(2)),
    category: overrides.category ?? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)],
    in_stock: overrides.in_stock ?? true,
  };
}

// reqres's classic /api/register only returns a success token for a
// small set of known fixture emails - it is NOT a real signup endpoint.
// Use this exact one for the "happy path" test; use buildRandomEmail()
// for the failure-path test.
export function buildRegisterPayload() {
  return {
    email: 'eve.holt@reqres.in',
    password: 'pistol',
  };
}

export function buildRandomEmail(): string {
  return `not_registered_${uniqueSuffix()}@reqres.in`;
}
