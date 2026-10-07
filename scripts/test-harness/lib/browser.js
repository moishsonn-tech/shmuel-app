import { chromium } from '@playwright/test';

// Every check gets a fresh browser + page, and always closes it — no leaked processes between
// runs, no shared state between checks.
export async function withBrowser(fn) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', msg => { if (msg.type() === 'error') console.log(`  [browser console error] ${msg.text()}`); });
  page.on('pageerror', err => console.log(`  [browser page error] ${err.message}`));
  try {
    return await fn(page);
  } finally {
    await browser.close();
  }
}
