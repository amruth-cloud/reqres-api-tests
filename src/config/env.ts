import * as dotenv from 'dotenv';
dotenv.config();

/**
 * Single source of truth for environment/config values.
 * Fail fast at startup if something required is missing, instead of
 * getting a confusing 401 three tests in.
 */
function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required env var: ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const env = {
  // Actual API host per the project's own docs is reqres.in, NOT app.reqres.in
  // (app.reqres.in is the dashboard UI only).
  baseUrl: required('REQRES_BASE_URL', 'https://reqres.in'),
  appUrl: required('REQRES_APP_URL', 'https://reqres.in'),
  // pro_... = manage key (server/admin, read+write). pub_... = public key (browser-safe, read-only).
  manageKey: process.env.REQRES_MANAGE_KEY ?? '',
  publicKey: process.env.REQRES_PUBLIC_KEY ?? '',
  // Only sent if you actually set it - not confirmed as required in this project's own docs,
  // unlike some public reqres.in marketing pages that reference it.
  envHeader: process.env.REQRES_ENV ?? '',
  collectionName: process.env.REQRES_COLLECTION_NAME ?? 'products',
  // Only needed for the app-user session flow tests - invite one via
  // the console first (Dashboard > App users > Invite).
  appUserEmail: process.env.REQRES_APP_USER_EMAIL ?? '',
};
