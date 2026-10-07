// Single source of truth for test-harness config. Reads the SAME .env the rest of the repo
// uses (repo root) — never a separate/duplicated env file — so there's one place credentials
// and URLs live for this project.
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in .env — see scripts/test-harness/README.md`);
  return v;
}

export const config = {
  appUrl: process.env.TEST_APP_URL || 'https://app.ensautogroup.com',
  supabaseUrl: required('SUPABASE_PROJECT_URL'),
  supabaseAnonKey: required('SUPABASE_ANON_KEY'),
  // Only required for setup/cleanup scripts (admin.* calls), not for the checks themselves.
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || null,
  testUserEmail: process.env.TEST_USER_EMAIL || 'test-harness@ensautogroup.com',
  testUserPassword: process.env.TEST_USER_PASSWORD || null,
  // Every row this harness creates carries this exact make — the ONE marker every check,
  // cleanup script, and RLS-safe query uses to recognize test data. Never reuse this string
  // for anything else; never write a check that creates test data without it.
  TEST_MARKER: 'ZZTEST-DONOTUSE',
};

export function requireServiceRole() {
  if (!config.supabaseServiceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not set in .env. This script needs it (bypasses RLS for ' +
      'test-user/allowlist setup or cross-cutting cleanup). Get it from the Supabase dashboard ' +
      '→ Settings → API → service_role key, and add it to the repo-root .env (gitignored).'
    );
  }
  return config.supabaseServiceRoleKey;
}
