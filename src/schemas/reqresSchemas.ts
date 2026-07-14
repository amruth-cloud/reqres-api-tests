import { z } from 'zod';

export const UserSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  first_name: z.string(),
  last_name: z.string(),
  avatar: z.string().url(),
});

export const ListUsersSchema = z.object({
  page: z.number(),
  per_page: z.number(),
  total: z.number(),
  total_pages: z.number(),
  data: z.array(UserSchema),
});

export const CreateUserResponseSchema = z.object({
  name: z.string(),
  job: z.string(),
  id: z.string(),
  createdAt: z.string(),
});

export const RegisterSuccessSchema = z.object({
  id: z.number(),
  token: z.string(),
});

export const ErrorResponseSchema = z.object({
  error: z.string(),
});

/**
 * Verified against the live API (2026-07-14) - the shape is NOT what
 * older reqres tutorials assume. A "record" always has this shape,
 * whether it comes back solo or inside a list:
 */
export const CollectionRecordSchema = z.object({
  id: z.union([z.string(), z.number()]),
  collection_id: z.string().optional(),
  project_id: z.union([z.number(), z.string()]).optional(),
  app_user_id: z.union([z.string(), z.number(), z.null()]).optional(),
  created_by: z.union([z.number(), z.string()]).optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  deleted_at: z.string().nullable().optional(),
  data: z.record(z.unknown()),
});

// POST (create) and GET (single) responses wrap ONE record under `data`:
// { "data": { id, ..., data: {...your fields} } }
export const CollectionRecordResponseSchema = z.object({
  data: CollectionRecordSchema,
});

// GET (list) responses wrap an ARRAY of records under `data`:
// { "data": [ { id, ..., data: {...} }, ... ] }
export const CollectionListResponseSchema = z.object({
  data: z.array(CollectionRecordSchema),
});

// PATCH (update) responses are a THINNER shape - just the patched
// fields echoed back plus updatedAt, NOT the full record:
// { "data": { <only the fields you patched> }, "updatedAt": "..." }
export const CollectionPatchResponseSchema = z.object({
  data: z.record(z.unknown()),
  updatedAt: z.string(),
});
