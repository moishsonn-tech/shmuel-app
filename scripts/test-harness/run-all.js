// Runs every registered check in order against the REAL deployed app. Stops at the first
// failure (each check builds confidence for the ones after it — no point running "add-edit-car"
// if "smoke" already shows the app doesn't even load). Prints a clear pass/fail summary an AI
// session can read and act on directly.
//
// Usage:
//   node run-all.js            — run everything in registry order
//   node run-all.js smoke      — run just one named check
import { registry } from './registry.js';

const only = process.argv[2];
const toRun = only ? registry.filter(c => c.name === only) : registry;
if (only && toRun.length === 0) {
  console.error(`No check named "${only}". Available: ${registry.map(c => c.name).join(', ')}`);
  process.exit(1);
}

let failed = false;
for (const check of toRun) {
  process.stdout.write(`\n▶ ${check.name} — ${check.description}\n`);
  const start = Date.now();
  try {
    const msg = await check.run();
    console.log(`  PASS (${Date.now() - start}ms) — ${msg}`);
  } catch (e) {
    console.error(`  FAIL (${Date.now() - start}ms) — ${e.message}`);
    failed = true;
    break; // stop at first failure — see comment above
  }
}

console.log(failed ? '\n✗ Test harness run FAILED.' : '\n✓ Test harness run passed.');
process.exit(failed ? 1 : 0);
