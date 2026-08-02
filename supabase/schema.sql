-- ENS Auto Group — Supabase schema
-- Run once in the Supabase project's SQL editor (Dashboard → SQL Editor → New query → paste → Run).
-- Mirrors the old Firestore `cars` collection: one row per car for its whole lifecycle
-- (status: 'in_stock' | 'sold') — nothing gets duplicated between an "inventory" list and a
-- "sold" list; they're just filtered views of the same table (same design as before, see README.md).

create table if not exists cars (
  id uuid primary key default gen_random_uuid(),
  make text,
  model text,
  year integer,
  mileage integer,
  vin text,               -- full VIN, added for Wave 3 sale-document autofill (optional)
  vin_last4 text,
  purchase_price numeric,
  purchase_date date,
  paid_by text,            -- who funded the purchase, e.g. 'Eitan' | 'Sam'
  seller_name text,
  seller_contact text,
  lot_location text,
  notes text,
  recon_notes text,        -- cleaning/repairs performed, editable while still in inventory
  recon_cost numeric,
  photos jsonb not null default '[]'::jsonb,   -- array of compressed base64 data URLs, same as before
  status text not null default 'in_stock',     -- 'in_stock' | 'sold'
  shortlisted boolean not null default false,
  sale_price numeric,
  sale_date date,
  sale_type text,          -- 'individual' | 'auction' | 'junk'
  buyer_name text,
  buyer_contact text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current on every write (replaces the client-set serverTimestamp() calls).
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists cars_set_updated_at on cars;
create trigger cars_set_updated_at
  before update on cars
  for each row execute function set_updated_at();

-- Required for Supabase Realtime (replaces Firestore's onSnapshot live sync).
alter publication supabase_realtime add table cars;

-- Row Level Security policy lives in policies.sql — run that file next.
alter table cars enable row level security;
