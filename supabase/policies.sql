-- ENS Auto Group — Row Level Security policy
-- Run once in the Supabase SQL editor, after schema.sql.

-- RLS policies only control ROW visibility — Postgres also needs table-level GRANTs before the
-- anon/authenticated roles can touch the table at all. If the project was created with
-- "Automatically expose new tables" unchecked (recommended, see schema.sql's setup notes), this
-- step is required or every query fails with "permission denied for table cars" even though a
-- policy allows it.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on cars to anon, authenticated;

-- ── Allowlist table (Wave 2) ──────────────────────────────────────────────
-- Who's allowed to sign in and touch car data. Email-based (not user_id) so an admin can add
-- someone before they've ever signed up — Supabase Auth account creation itself stays open (any
-- email can request a magic link), but DATA ACCESS is gated by this table, checked in every RLS
-- policy below. Self-referential policy: only an already-allowed user can read/add/remove rows —
-- this is also what the in-app "Manage users" screen calls directly (no service_role key, no
-- custom backend needed).
create table if not exists allowed_emails (
  email text primary key,
  added_by text,
  created_at timestamptz not null default now()
);
alter table allowed_emails enable row level security;
grant usage on schema public to authenticated;
grant select, insert, delete on allowed_emails to authenticated;

-- A policy that queries the SAME table it protects causes "infinite recursion detected in
-- policy" — Postgres re-applies the policy to the inner SELECT too. Wrap the lookup in a
-- SECURITY DEFINER function instead; it runs with the function owner's privileges, bypassing
-- RLS for its own internal query, which breaks the recursion.
create or replace function is_allowed_email(check_email text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(select 1 from allowed_emails where lower(email) = lower(check_email));
$$;

drop policy if exists "allowed_emails_self" on allowed_emails;
create policy "allowed_emails_self" on allowed_emails
  for all
  using (is_allowed_email(auth.jwt()->>'email'))
  with check (is_allowed_email(auth.jwt()->>'email'));

-- Bootstrap the first allowed user (run once — replace with the real first admin's email):
-- insert into allowed_emails (email, added_by) values ('someone@example.com', 'bootstrap')
--   on conflict (email) do nothing;

-- ── cars table: locked down to the allowlist ──────────────────────────────
drop policy if exists "cars_open" on cars;
drop policy if exists "cars_allowed_users" on cars;
create policy "cars_allowed_users" on cars
  for all
  using (is_allowed_email(auth.jwt()->>'email'))
  with check (is_allowed_email(auth.jwt()->>'email'));
