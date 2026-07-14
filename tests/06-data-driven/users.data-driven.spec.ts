import { test, expect } from '@playwright/test';
import { ReqresClient } from '@src/clients/reqresClient';

/**
 * LEVEL 6 - DATA-DRIVEN TESTING
 * Goal: run the same assertion logic across a table of inputs
 * instead of copy-pasting near-identical test blocks.
 */
const userIdCases: { id: number; expectedStatus: number; description: string }[] = [
  { id: 1, expectedStatus: 200, description: 'first valid user' },
  { id: 12, expectedStatus: 200, description: 'last valid user (boundary)' },
  { id: 13, expectedStatus: 404, description: 'just past the last valid id (boundary)' },
  { id: 0, expectedStatus: 404, description: 'id zero' },
  { id: -1, expectedStatus: 404, description: 'negative id' },
];

test.describe('Data-driven: GET /api/users/:id boundary matrix', () => {
  let client: ReqresClient;

  test.beforeAll(async () => {
    client = await ReqresClient.create();
  });

  test.afterAll(async () => {
    await client.dispose();
  });

  for (const { id, expectedStatus, description } of userIdCases) {
    test(`id=${id} (${description}) -> ${expectedStatus}`, async () => {
      const res = await client.getUser(id);
      expect(res.status()).toBe(expectedStatus);
    });
  }
});

const registerCases = [
  { email: 'eve.holt@reqres.in', password: 'pistol', expectedStatus: 200, description: 'known fixture user' },
  { email: 'eve.holt@reqres.in', password: '', expectedStatus: 400, description: 'missing password' },
  { email: '', password: 'pistol', expectedStatus: 400, description: 'missing email' },
  { email: 'unknown_user@reqres.in', password: 'pistol', expectedStatus: 400, description: 'unregistered email' },
];

test.describe('Data-driven: POST /api/register matrix', () => {
  let client: ReqresClient;

  test.beforeAll(async () => {
    client = await ReqresClient.create();
  });

  test.afterAll(async () => {
    await client.dispose();
  });

  for (const { email, password, expectedStatus, description } of registerCases) {
    test(`${description} -> ${expectedStatus}`, async () => {
      const res = await client.register({ email, password });
      expect(res.status()).toBe(expectedStatus);
    });
  }
});
