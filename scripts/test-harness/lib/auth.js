// Logs the test user into a REAL Playwright browser page against the REAL deployed app —
// no mocked auth, no stubbed network. The only thing this skips is clicking a magic-link email
// (there's no inbox to check in an automated run); everything downstream is the real Supabase
// Auth flow, the real RLS policy, the real app code.
import { createClient } from '@supabase/supabase-js';
import { config } from './config.js';

export async function getTestSession() {
  if (!config.testUserPassword) {
    throw new Error(
      'TEST_USER_PASSWORD is not set in .env. Run `node setup-test-user.js` first — it creates ' +
      'the test account and prints the password to add to .env.'
    );
  }
  const sb = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await sb.auth.signInWithPassword({
    email: config.testUserEmail,
    password: config.testUserPassword,
  });
  if (error) throw new Error(`Test user sign-in failed: ${error.message}`);
  return data.session;
}

// Writes the session into the page's own origin using the SDK's own setSession() — not a
// hand-crafted localStorage key — so it stays correct even if the supabase-js version (loaded
// unpinned from esm.sh, same as the app itself) changes its storage format later.
export async function loginBrowser(page, session) {
  await page.goto(config.appUrl);
  await page.evaluate(
    async ({ url, anonKey, accessToken, refreshToken }) => {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      const sb = createClient(url, anonKey);
      const { error } = await sb.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      if (error) throw new Error(error.message);
    },
    {
      url: config.supabaseUrl,
      anonKey: config.supabaseAnonKey,
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    }
  );
  await page.reload();
  // The app itself toggles body.signed-out based on S.session — wait for that exact signal
  // rather than guessing at a nav element, so this stays correct if the UI changes later.
  await page.waitForSelector('body:not(.signed-out)', { timeout: 15000 });
}
