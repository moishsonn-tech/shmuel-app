// service_role client — bypasses RLS. Only for test-harness setup/cleanup (creating the test
// auth user, managing the allowlist, deleting tagged test rows). NEVER used by the checks
// themselves to read app state — checks must go through the real UI so they exercise the same
// RLS path a real user does.
import { createClient } from '@supabase/supabase-js';
import { config, requireServiceRole } from './config.js';

export function supabaseAdmin() {
  return createClient(config.supabaseUrl, requireServiceRole(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
