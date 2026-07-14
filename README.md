# reqres-api-tests

A TypeScript + Playwright API test automation architecture built against **reqres.in**, going from basics to advanced. Designed to be a reusable template — swap the client/schema layer and it works for any REST API.

## Why this architecture

reqres.in today has two distinct surfaces, and the framework treats them as two different test targets on purpose:

| Surface | What it is | What it's good for | Client |
|---|---|---|---|
| Classic endpoints (`/api/users`, `/api/register`, `/api/login`) | Stateless mock — responses look real but nothing persists | Learning HTTP verbs, status codes, basic contract testing | `ReqresClient` |
| Projects / Collections (`/api/collections/{name}/records`) | Real backend you provision at app.reqres.in — data persists, has auth keys | Real CRUD persistence, auth/authorization testing, end-to-end lifecycle tests | `CollectionsClient` |

Testing only the classic endpoints teaches you HTTP mechanics but not persistence or auth. This architecture covers both.

## Rate limits (important)

Confirmed 2026-07-14 via a live `429` response: this project's **Free tier allows only 250 requests/day**, shared across every endpoint (classic and Collections alike). A single full `npm test` run burns 40+ of those. Repeated full runs during active development exhaust it quickly — and requests right at the boundary can behave inconsistently (a write can return `200` while a subsequent read reflects stale data) rather than failing cleanly, which is confusing to debug if you don't know the quota exists.

Every test in `04-collections-crud`, `05-auth-sessions`, and `07-chained-workflows` uses an `expectStatus()` helper (`src/utils/assertions.ts`) instead of a bare `expect(res.status())` — it detects a `429` and fails with a clear message (remaining quota, reset time, upgrade link) instead of letting execution continue into a confusing downstream assertion failure.

**While iterating, avoid running the full suite repeatedly.** Use the narrower scripts instead:
```bash
npm run test:collections   # just Level 4
npm run test:e2e-flows     # just Level 7
```
If you do hit the limit, either wait for the daily reset (midnight UTC) or upgrade the project's plan at `app.reqres.in/upgrade`.

## One-time setup

### 1. Install dependencies
```bash
npm install
npx playwright install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Then fill in your keys from `app.reqres.in` → your project → **API keys**:
- `REQRES_MANAGE_KEY` — the `pro_...` key (server/admin, read+write)
- `REQRES_PUBLIC_KEY` — the `pub_...` key (browser-safe, read-only)

**Important, confirmed from the project's own "API call crib" docs:** the real API host is `https://reqres.in`, not `app.reqres.in` — the latter is the dashboard UI only. Both `.env.example` defaults already point at the right host.

Leave `REQRES_MANAGE_KEY` / `REQRES_PUBLIC_KEY` blank only if you haven't created a project yet — as of the current reqres.in, **every** endpoint (including the classic `/api/users` ones) requires `x-api-key`, so Levels 0–3 will 401 without at least the public key set.

### 3. Your collection (already provisioned)
If you're working from an existing project like `clear-ocean-api`, you likely already have a `products` collection with sample records shaped like:
```json
{ "name": "Wireless Headphones", "price": 59.99, "category": "Electronics", "in_stock": true }
```
`REQRES_COLLECTION_NAME` in `.env.example` defaults to `products` to match. If your collection has a different name or shape, update `REQRES_COLLECTION_NAME` and the `buildProductPayload` factory in `src/utils/testData.ts` to match your actual fields.

### 4. App-user session flow (optional, Level 5 extra)
The console exposes a second auth model — app-user login/verify → Bearer session — separate from the manage/public key model:
```
POST /api/app-users/login   (x-api-key)  -> { token, expires_in_minutes }
POST /api/app-users/verify  (no key)     -> { session_token, app_user }
GET  /app/collections/{name}/records (Authorization: Bearer <session_token>)
```
To test this, invite an app user in the dashboard (**Dashboard → App users → Invite**) and set `REQRES_APP_USER_EMAIL` in `.env`. Tests auto-skip until you do.

## Running tests

```bash
npm test                    # everything
npm run test:smoke          # level 0
npm run test:crud           # level 1
npm run test:negative       # level 2
npm run test:schema         # level 3
npm run test:collections    # level 4 (needs manage key)
npm run test:auth           # level 5 (needs manage + read key)
npm run test:data-driven    # level 6
npm run test:e2e-flows      # level 7 (needs manage key)
npm run report               # open the last HTML report
```

## The progression (basics → advanced)

**Level 0 — Smoke** (`tests/00-smoke`)
Is the API even reachable? One assertion per check. This is what you run first in CI to fail fast before burning time on the full suite.

**Level 1 — Classic CRUD** (`tests/01-classic-crud`)
Every HTTP verb (GET/POST/PUT/PATCH/DELETE) against `/api/users`, asserting status codes and response shape. This is where you learn the difference between PUT (full replace) and PATCH (partial update), and why DELETE returns 204 with no body.

**Level 2 — Negative / edge cases** (`tests/02-negative`)
Non-existent IDs, missing required fields, boundary values, malformed bodies. Most real bugs live here, not in the happy path — a mature suite has more negative tests than positive ones.

**Level 3 — Schema / contract validation** (`tests/03-schema-validation`)
Uses Zod to assert the exact shape of a response, not just its status code. This catches a provider silently renaming a field or changing a type — the kind of break that a status-code-only check misses completely.

**Level 4 — Collections CRUD (real persistence)** (`tests/04-collections-crud`)
Same CRUD verbs, but against your real Project. Now you can prove a write actually stuck by reading it back afterward — something the classic mock endpoints can't demonstrate. Includes cleanup in `afterAll` so repeat runs don't pile up junk data.

**Level 5 — Auth & authorization boundaries** (`tests/05-auth-sessions`)
Two files here. `app-user-session.spec.ts` tests *permission enforcement* on the manage/public key model: missing key → 401, invalid key → 401/403, public (read-only) key can read but is rejected on write. `app-user-flow.spec.ts` exercises the separate app-user session model (login → verify → Bearer reads) discovered in the console's own docs — this is the level most tutorials skip and most production bugs live in.

**Level 6 — Data-driven testing** (`tests/06-data-driven`)
The same assertion logic run across a table of inputs (boundary IDs, register-payload matrix) instead of duplicating near-identical test blocks. Scales cleanly as you add more cases.

**Level 7 — Chained end-to-end workflows** (`tests/07-chained-workflows`)
One test modeling a full resource lifecycle — create → locate → update → verify persisted → delete → verify gone — using `test.step()` to keep each phase readable in the report. This is the pattern to reuse for real business workflows (e.g. order created → discount applied → total recalculated → order cancelled).

## Design decisions worth knowing

- **Client wrapper classes, not raw `request` calls in tests.** `ReqresClient` / `CollectionsClient` centralize base URL, headers, and auth so a test file never touches request plumbing — swap the API entirely and only two files change.
- **Config fails fast.** `src/config/env.ts` throws immediately if a required var is missing, rather than letting you debug a confusing 401 three tests deep.
- **Tests auto-skip instead of failing** when prerequisite keys aren't configured (Levels 4/5/7), so the suite is runnable at every stage of setup rather than all-or-nothing.
- **Cleanup lives in `afterAll`/inline**, so re-running the suite doesn't accumulate orphaned test data in your collection.
- **No faker dependency.** `src/utils/testData.ts` generates unique-enough values with `Date.now()` + random — swap in `@faker-js/faker` later if you need richer data.
- **Zod for contracts** instead of hand-rolled shape checks — `safeParse` gives you readable diffs on failure instead of a single boolean.
- **`test.describe.configure({ mode: 'serial' })` on Level 4.** `playwright.config.ts` sets `fullyParallel: true`, which lets Playwright run tests from the same file in different worker processes - and workers don't share JS memory. Level 4's tests pass a `createdId` from the CREATE test to later READ/UPDATE/DELETE tests, so without `serial` mode those tests can land in different workers and see `createdId` as `undefined`. If you add more tests that share state across `test()` blocks, either give that describe block `serial` mode too, or better, fold the steps into one `test()` with `test.step()` like Level 7 does - it sidesteps the whole class of bug.
- **Unique names, not fixed ones, against real persisted data.** Level 7 originally used a hardcoded record name; a failed run left an orphan record behind, and the next run's `.find()` matched the stale one instead of the new one - a false failure that had nothing to do with the code under test. Every record created against your real collection now gets a per-run unique name/suffix, and cleanup is wrapped in `try/finally` so a mid-test assertion failure can't skip it.

## CI

`.github/workflows/api-tests.yml` runs the full suite on push/PR and nightly on a schedule. Store `REQRES_MANAGE_KEY` / `REQRES_READ_KEY` as repo **secrets**, and the base URLs / collection name as repo **variables**.

## Extending this to a real project at work

1. Replace `src/clients/*` with clients for your actual services (Kong-fronted APIs, Cognito-authenticated endpoints, etc.) — the pattern (one class per API surface, methods returning `APIResponse`) stays the same.
2. Replace `src/schemas/*` with Zod schemas generated from your OpenAPI spec if you have one.
3. Keep the level structure (smoke → CRUD → negative → contract → persistence → auth → data-driven → e2e) — it scales to any domain, it's not reqres-specific.
# reqres-api-tests
