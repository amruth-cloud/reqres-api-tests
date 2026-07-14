import { APIRequestContext, APIResponse, request } from '@playwright/test';
import { env } from '@src/config/env';
import { ReqresUser } from '@src/types';

/**
 * Thin wrapper around the classic /api/users endpoints.
 * No auth required per reqres.in docs for these, but we attach
 * x-api-key when present since reqres has been tightening this -
 * if you start seeing 401s on classic endpoints, that's why.
 */
export class ReqresClient {
  private constructor(private ctx: APIRequestContext) {}

  static async create(): Promise<ReqresClient> {
    const ctx = await request.newContext({
      baseURL: env.baseUrl,
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        // Confirmed: reqres.in now requires x-api-key on classic endpoints too, not just Collections.
        ...(env.publicKey ? { 'x-api-key': env.publicKey } : {}),
      },
    });
    return new ReqresClient(ctx);
  }

  listUsers(page = 1): Promise<APIResponse> {
    return this.ctx.get(`/api/users?page=${page}`);
  }

  getUser(id: number): Promise<APIResponse> {
    return this.ctx.get(`/api/users/${id}`);
  }

  createUser(payload: Partial<ReqresUser>): Promise<APIResponse> {
    return this.ctx.post('/api/users', { data: payload });
  }

  updateUser(id: number, payload: Partial<ReqresUser>, method: 'PUT' | 'PATCH' = 'PUT'): Promise<APIResponse> {
    return method === 'PUT'
      ? this.ctx.put(`/api/users/${id}`, { data: payload })
      : this.ctx.patch(`/api/users/${id}`, { data: payload });
  }

  deleteUser(id: number): Promise<APIResponse> {
    return this.ctx.delete(`/api/users/${id}`);
  }

  /** Escape hatch for tests that need a non-standard body (e.g. malformed JSON). */
  rawPost(path: string, rawBody: string): Promise<APIResponse> {
    return this.ctx.post(path, { data: rawBody, headers: { 'Content-Type': 'application/json' } });
  }

  register(payload: { email: string; password: string }): Promise<APIResponse> {
    return this.ctx.post('/api/register', { data: payload });
  }

  login(payload: { email: string; password: string }): Promise<APIResponse> {
    return this.ctx.post('/api/login', { data: payload });
  }

  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }
}
