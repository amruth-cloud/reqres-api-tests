import { APIRequestContext, APIResponse, request } from '@playwright/test';
import { env } from '@src/config/env';

/**
 * Wraps the Collections API: /api/collections/{collection}/records
 * This is where REAL persistent CRUD happens - requires a Project
 * created at app.reqres.in with a manage key (read/write) or
 * read key (read-only, used to assert least-privilege behavior).
 */
export class CollectionsClient {
  private constructor(
    private ctx: APIRequestContext,
    public readonly collection: string,
  ) {}

  static async create(
    keyType: 'manage' | 'read' = 'manage',
    collection: string = env.collectionName,
  ): Promise<CollectionsClient> {
    const apiKey = keyType === 'manage' ? env.manageKey : env.publicKey;
    const ctx = await request.newContext({
      baseURL: env.appUrl,
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        ...(env.envHeader ? { 'X-Reqres-Env': env.envHeader } : {}),
      },
    });
    return new CollectionsClient(ctx, collection);
  }

  list(): Promise<APIResponse> {
    return this.ctx.get(`/api/collections/${this.collection}/records`);
  }

  getById(id: string | number): Promise<APIResponse> {
    return this.ctx.get(`/api/collections/${this.collection}/records/${id}`);
  }

  create(data: Record<string, unknown>): Promise<APIResponse> {
    return this.ctx.post(`/api/collections/${this.collection}/records`, { data: { data } });
  }

  update(id: string | number, data: Record<string, unknown>): Promise<APIResponse> {
    return this.ctx.patch(`/api/collections/${this.collection}/records/${id}`, { data: { data } });
  }

  delete(id: string | number): Promise<APIResponse> {
    return this.ctx.delete(`/api/collections/${this.collection}/records/${id}`);
  }

  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }
}
