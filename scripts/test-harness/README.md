# ENS Auto Group — test harness

Real-browser, real-backend end-to-end checks. **Not unit tests, not mocks, not a simulation** —
this drives the actual deployed app (`https://app.ensautogroup.com`) with a real login against
the real Supabase project, using Playwright (Chromium) to click through the real UI. The only
thing it skips is clicking a magic-link email (there's no inbox to check in an automated run) —
a dedicated test account signs in with a password via Supabase Auth's real password flow instead;
everything downstream is the real RLS policy and the real app code.

## Why this exists
So an AI coding session can check its own work against the real thing and loop to fix problems,
instead of stopping at "it compiles" / "the console is clean." See the root `CLAUDE.md` for when
to use it.

## One-time setup
1. Add `SUPABASE_SERVICE_ROLE_KEY` to the repo-root `.env` (Supabase dashboard → Settings → API →
   service_role key). Never used by the app itself — only by this harness's setup/cleanup scripts,
   which bypass RLS on purpose (creating the test user, force-cleaning stray test rows).
2. `cd scripts/test-harness && npm install && npx playwright install chromium`
3. `node setup-test-user.js` — creates a dedicated auth user (`test-harness@ensautogroup.com` by
   default) and adds it to the allowlist. Prints a `TEST_USER_PASSWORD` to add to the repo-root
   `.env`. Safe to re-run any time (idempotent).

## Running it
```
cd scripts/test-harness
node run-all.js              # every check, in order, stops at first failure
node run-all.js smoke        # just one named check
```
Exit code 0 = everything passed. Non-zero = read the printed failure — it includes the real
browser console/page errors captured during the run, not just an assertion message.

## Test data isolation (the one convention that matters most)
Every row a check creates has `make = "ZZTEST-DONOTUSE"` (see `lib/config.js`'s `TEST_MARKER`).
This is the **single source of truth** for "this row is fake" — every check, every cleanup path,
and any manual look at the live app all key off this exact string. It runs against the **same
production Supabase project** as the real app (a second project was considered and rejected — it
would mean a second `schema.sql`/`policies.sql` to keep in sync forever, a drift risk the
project's own codebase review already flagged elsewhere).
- Each check that writes data cleans up in a `finally` block, so cleanup runs even on failure.
- `node cleanup.js` is the standalone escape hatch — deletes every tagged row, regardless of
  which check created it or whether it finished. Safe to run any time.
- **Never write a check that inserts into `cars` without this marker.**

## Registry of available actions (SSOT: `registry.js`)
`registry.js` is the one place that lists every check that exists and the order they run in.
This table is a human-readable mirror of it — **when you add a check, update both, in the same
commit.**

| Action | What it does |
|---|---|
| `smoke` | Logs in, confirms the real app renders. Zero data writes. Run first — everything else assumes it passes. |
| `add-edit-car` | Add a car through the real form → verify in Inventory + Dashboard → edit → mark sold → verify in Financials. Cleans up after itself. |

## Conventions for adding a new check
1. Create `checks/<name>.js`, exporting an async function that throws on failure and returns a
   short string describing what it verified on success (see `checks/smoke.js` for the shape).
2. Use `lib/auth.js`'s `getTestSession()` + `loginBrowser()` to sign in — never hand-roll auth.
3. If it writes to `cars`, tag every row via `lib/testData.js`'s `testCarDefaults()` /
   `TEST_MARKER`, and delete what you created in a `finally` block (`deleteAllTestCars` or a more
   targeted delete if you need to leave other test rows alone mid-suite).
4. Drive the UI the way a real user would — click real buttons via `data-action` selectors (the
   same attribute the app's own event delegation uses), fill real form fields by `name`/
   `data-combo`. Don't call Supabase directly for anything the check is supposed to be verifying;
   direct Supabase access (`lib/supabaseAdmin.js`) is only for setup/cleanup, not verification.
5. Register it in `registry.js` (position matters — put fast/foundational checks first) and add
   a row to the table above, in the same commit.
6. Run it standalone first (`node checks/<name>.js`) before adding to `run-all.js`'s flow, and
   run the full suite after to make sure it doesn't leave data earlier checks would trip on.

## What this deliberately doesn't cover yet
- **VIN barcode camera scanning** — no real camera in a headless browser, and faking one is
  exactly the kind of simulation this harness is meant to avoid. The VIN *field* (save/derive of
  `vinLast4`) is coverable by a future check; live barcode decoding still needs a human with a
  phone to verify (see the VIN-scan feature's original rollout notes).
- Photo upload, Share-listing clipboard/download, and passkey sign-in are all real, Playwright-
  automatable flows — not yet built. Good next additions, following the convention above.
