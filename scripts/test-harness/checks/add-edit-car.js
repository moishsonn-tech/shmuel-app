// Action: add-edit-car — the core arc: add a car through the REAL form, verify it shows up in
// Inventory/Dashboard, edit it, mark it sold, verify it shows up in Financials. Every write goes
// through the real UI (not the Supabase API directly) so this exercises exactly what a user's
// browser exercises. Test data is always cleaned up in `finally`, pass or fail.
import { withBrowser } from '../lib/browser.js';
import { getTestSession, loginBrowser } from '../lib/auth.js';
import { supabaseAdmin } from '../lib/supabaseAdmin.js';
import { deleteAllTestCars } from '../lib/testData.js';
import { config } from '../lib/config.js';

const MARKER = config.TEST_MARKER;

export async function addEditCar() {
  const session = await getTestSession();
  const admin = supabaseAdmin();
  try {
    await withBrowser(async page => {
      await loginBrowser(page, session);

      // ── Add ──────────────────────────────────────────────────────────
      await page.click('[data-action="add-car"]');
      await page.waitForSelector('#car-form');
      await page.fill('[data-combo="make"]', MARKER);
      await page.fill('[data-combo="model"]', 'Harness Run');
      await page.fill('[name="year"]', '2020');
      await page.fill('[name="mileage"]', '12345');
      await page.fill('[name="purchasePrice"]', '5000');
      await page.fill('[name="lotLocation"]', 'TEST — safe to delete');
      await page.click('[data-action="submit-car"]');
      await page.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 10000 });

      // ── Verify it landed in Inventory ──────────────────────────────────
      await page.click('[data-action="nav"][data-view="inventory"]');
      await page.waitForSelector(`.car-row:has-text("${MARKER}")`, { timeout: 10000 });

      // ── Verify Dashboard's "In inventory" count reflects it ────────────
      await page.click('[data-action="nav"][data-view="dashboard"]');
      await page.waitForSelector('.stat-grid');
      const inStockBefore = Number(await page.textContent('.stat-tile:has-text("In inventory") .stat-value'));
      if (!(inStockBefore >= 1)) throw new Error(`Expected in-inventory count >= 1, got ${inStockBefore}`);

      // ── Edit ─────────────────────────────────────────────────────────
      await page.click('[data-action="nav"][data-view="inventory"]');
      await page.click(`.car-row:has-text("${MARKER}")`);
      await page.waitForSelector('.modal');
      await page.click('[data-action="edit-car"]');
      await page.waitForSelector('#car-form');
      await page.fill('[name="mileage"]', '54321');
      await page.click('[data-action="submit-car"]');
      await page.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 10000 });
      await page.click('[data-action="nav"][data-view="inventory"]');
      await page.waitForSelector(`.car-row:has-text("${MARKER}")`);
      const rowText = await page.textContent(`.car-row:has-text("${MARKER}")`);
      if (!rowText.includes('54,321')) throw new Error(`Edit didn't stick — row shows: ${rowText}`);

      // ── Mark sold ────────────────────────────────────────────────────
      await page.click(`.car-row:has-text("${MARKER}")`);
      await page.waitForSelector('.modal');
      await page.click('[data-action="open-sold-form"]');
      await page.waitForSelector('#sold-form');
      await page.fill('[name="salePrice"]', '7500');
      await page.selectOption('[name="saleType"]', 'individual');
      await page.click('[data-action="submit-sold"]');
      await page.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 10000 });

      // ── Verify it shows up in Financials as sold ────────────────────────
      await page.click('[data-action="nav"][data-view="financials"]');
      await page.waitForSelector(`.car-row:has-text("${MARKER}")`, { timeout: 10000 });
      const soldRowText = await page.textContent(`.car-row:has-text("${MARKER}")`);
      if (!soldRowText.includes('Sold')) throw new Error(`Financials row doesn't show Sold badge: ${soldRowText}`);
    });
    return 'Add → Inventory/Dashboard → Edit → Mark sold → Financials all verified against the real app.';
  } finally {
    const n = await deleteAllTestCars(admin);
    console.log(`  (cleanup: removed ${n} tagged test row(s))`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  addEditCar().then(msg => { console.log(`PASS — ${msg}`); process.exit(0); })
    .catch(e => { console.error(`FAIL — ${e.message}`); process.exit(1); });
}
