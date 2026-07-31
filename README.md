# ENS Auto Group — Inventory

Phone-friendly inventory, financials, and search tool for ENS Auto Group (buy → lot → sell to
individuals / auction / junk).

## What's built
- **Dashboard** — cars currently in inventory, invested capital, avg days on lot, lifetime profit.
- **Inventory** — every car on the lot, sorted by days-sitting; add/edit; mark sold.
- **Financials** — revenue/profit/margin, avg days to sell, revenue-by-channel chart, sold history.
- **Search** — find any car by make/model across current + sold inventory.
- **Shortlist** — star cars from Inventory to watch them on their own page.

Data model: a single Supabase Postgres table `cars`, one row per car for its whole lifecycle
(`status: 'in_stock' | 'sold'`) — so nothing gets duplicated between an "inventory" list and a
"sold" list; they're just filtered views of the same record.

## Setup status
**Migrating from Firebase/Firestore + GitHub Pages to Supabase + Cloudflare Pages** (passkey login
is the reason — see CLAUDE.md's Auth note). To finish wiring it up:
1. Create a Supabase project (supabase.com) → SQL Editor → run `supabase/schema.sql`, then
   `supabase/policies.sql`.
2. Project Settings → API → copy the Project URL and anon public key into the
   `SUPABASE_URL` / `SUPABASE_ANON_KEY` constants near the top of `frontend/index.html`'s
   `<script type="module">` block (these are public, not secrets — the real security boundary is
   the RLS policy in `supabase/policies.sql`).
3. Run `scripts/migrate-firestore-to-supabase.js` once to copy over the existing car records (see
   that file's header comment for setup steps).
4. Connect a Cloudflare Pages project to this GitHub repo (`ensautogroup/ensautogroup`), build
   command none, output directory `frontend/`. Point the `ensautogroup.com` domain at it once
   verified.

If this ever needs to move to a different Supabase project: create it, re-run `schema.sql` +
`policies.sql`, and copy the new Project URL/anon key into `frontend/index.html`.

## ⚠️ No login screen yet — read before putting in real data
There's currently no sign-in gate. Anyone who has the Pages URL can read and write every car
record, including seller/buyer contact info and prices — the RLS policy is wide open on purpose
(see `supabase/policies.sql`). That's fine while the link is private and unlisted. Before sharing
the URL more broadly, the passkey login (Supabase Auth's native WebAuthn support) needs to be
wired up and the locked-down RLS policy (pre-written as a comment block at the bottom of
`supabase/policies.sql`) swapped in.

## Adding features later
Read `INTEGRATIONS.md` before wiring in anything new (photos/file storage, email alerts, SMS,
PDF reports, etc.) — it has the owner's proven picks and paid-for gotchas per category.
