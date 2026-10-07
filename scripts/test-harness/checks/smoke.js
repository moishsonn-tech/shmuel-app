// Action: smoke — the fastest, lowest-risk check. Logs in and confirms the app actually renders
// against the real live deploy. Zero data writes. Run this first, always — if it fails, nothing
// else in the harness can be trusted either.
import { withBrowser } from '../lib/browser.js';
import { getTestSession, loginBrowser } from '../lib/auth.js';

export async function smoke() {
  const session = await getTestSession();
  await withBrowser(async page => {
    await loginBrowser(page, session);
    await page.waitForSelector('#view .stat-grid', { timeout: 10000 });
    const title = await page.textContent('h1');
    if (!title) throw new Error('Dashboard rendered but has no <h1> — layout may be broken');
  });
  return 'App loads and a real login reaches the dashboard.';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  smoke().then(msg => { console.log(`PASS — ${msg}`); process.exit(0); })
    .catch(e => { console.error(`FAIL — ${e.message}`); process.exit(1); });
}
