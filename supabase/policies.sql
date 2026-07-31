-- ENS Auto Group — Row Level Security policy
-- Run once in the Supabase SQL editor, after schema.sql.

-- TEMPORARY / OPEN — no login screen in the app yet (Wave 1 of the Supabase migration; passkey
-- login lands in Wave 2). This means: anyone who has (or guesses) the Cloudflare Pages URL for
-- this app can read AND write every car record — including seller/buyer contact info and
-- purchase/sale prices. Fine while the app is private-URL-only and pre-launch — same accepted
-- interim state the old firestore.rules had. Before sharing the link widely, swap this policy for
-- the LOCKED-DOWN version below.
drop policy if exists "cars_open" on cars;
create policy "cars_open" on cars
  for all
  using (true)
  with check (true);

-- RLS policies only control ROW visibility — Postgres also needs table-level GRANTs before the
-- anon/authenticated roles can touch the table at all. If the project was created with
-- "Automatically expose new tables" unchecked (recommended, see schema.sql's setup notes), this
-- step is required or every query fails with "permission denied for table cars" even though the
-- policy above allows it.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on cars to anon, authenticated;

-- ── LOCKED-DOWN VERSION (swap in once passkey login is wired up — Wave 2) ──
-- Requires Supabase Auth to be configured first (passkeys, see INTEGRATIONS.md §4), then run:
--
-- drop policy if exists "cars_open" on cars;
-- create policy "cars_authenticated" on cars
--   for all
--   using (auth.uid() is not null)
--   with check (auth.uid() is not null);
--
-- If more than one login should ever be restricted to specific people (not just "any signed-in
-- user"), add an allowlist table (e.g. `allowed_users(user_id uuid primary key)`) and change the
-- policy to `using (auth.uid() in (select user_id from allowed_users))`.
