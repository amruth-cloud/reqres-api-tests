import { APIRequestContext, APIResponse, request } from '@playwright/test';
import { env } from '@src/config/env';

/**
 * Wraps the app-user session flow discovered in the project's own
 * "API call crib" docs:
 *   1. POST /api/app-users/login   (x-api-key)   -> magic-link token
 *   2. POST /api/app-users/verify  (no key)       -> session_token + app_user
 *   3. GET  /app/collections/{name}/records (Bearer session_token)
 *
 * This is a different auth model from the manage/public x-api-key model -
 * it isolates reads/writes to a single invited app user rather than the
 * whole project. Useful for testing per-user data isolation.
 */
export class AppUserSessionClient {
  private constructor(private ctx: APIRequestContext) {}

  static async create(): Promise<AppUserSessionClient> {
    const ctx = await request.newContext({
      baseURL: env.baseUrl,
      extraHTTPHeaders: { 'Content-Type': 'application/json' },
    });
    return new AppUserSessionClient(ctx);
  }

  /** Step 1: request a magic-link token for an invited app user's email. */
  login(email: string): Promise<APIResponse> {
    return this.ctx.post('/api/app-users/login', {
      data: { email },
      headers: { 'x-api-key': env.manageKey },
    });
  }

  /** Step 2: exchange the magic-link token for a session_token. */
  verify(magicLinkToken: string): Promise<APIResponse> {
    return this.ctx.post('/api/app-users/verify', { data: { token: magicLinkToken } });
  }

  /** Step 3: read a collection scoped to the authenticated app user. */
  listOwnRecords(sessionToken: string, collection: string = env.collectionName): Promise<APIResponse> {
    return this.ctx.get(`/app/collections/${collection}/records`, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    });
  }

  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }
}
