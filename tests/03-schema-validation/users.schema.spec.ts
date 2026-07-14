import { test, expect } from '@playwright/test';
import { ReqresClient } from '@src/clients/reqresClient';
import {
  ListUsersSchema,
  UserSchema,
  CreateUserResponseSchema,
  RegisterSuccessSchema,
} from '@src/schemas/reqresSchemas';
import { buildUserPayload, buildRegisterPayload } from '@src/utils/testData';

/**
 * LEVEL 3 - SCHEMA / CONTRACT VALIDATION
 * Goal: don't just check status codes - assert the response SHAPE
 * matches a contract. This catches breaking changes the provider
 * makes silently (renamed field, type change, removed field).
 */
test.describe('Contract validation', () => {
  let client: ReqresClient;

  test.beforeAll(async () => {
    client = await ReqresClient.create();
  });

  test.afterAll(async () => {
    await client.dispose();
  });

  test('GET /api/users list matches ListUsersSchema', async () => {
    const res = await client.listUsers(1);
    const body = await res.json();
    const result = ListUsersSchema.safeParse(body);
    expect(result.success, JSON.stringify(result.success ? null : result.error.issues)).toBe(true);
  });

  test('GET /api/users/:id matches UserSchema', async () => {
    const res = await client.getUser(2);
    const body = await res.json();
    const result = UserSchema.safeParse(body.data);
    expect(result.success, JSON.stringify(result.success ? null : result.error.issues)).toBe(true);
  });

  test('POST /api/users matches CreateUserResponseSchema', async () => {
    const res = await client.createUser(buildUserPayload());
    const body = await res.json();
    const result = CreateUserResponseSchema.safeParse(body);
    expect(result.success, JSON.stringify(result.success ? null : result.error.issues)).toBe(true);
  });

  test('POST /api/register success matches RegisterSuccessSchema', async () => {
    const res = await client.register(buildRegisterPayload());
    const body = await res.json();
    const result = RegisterSuccessSchema.safeParse(body);
    expect(result.success, JSON.stringify(result.success ? null : result.error.issues)).toBe(true);
  });
});
