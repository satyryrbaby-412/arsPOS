-- arsPOS FINAL SUPABASE SETUP
-- Run once in Supabase SQL Editor before deploying to Vercel.
-- This keeps pos_state as the single cloud-backed state store used by the app.

create extension if not exists pgcrypto;

create table if not exists public.pos_state (
  id uuid primary key default gen_random_uuid(),
  store_key text not null unique,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id uuid primary key,
  name text,
  receipt_name text,
  phone text,
  address text,
  language text not null default 'id',
  default_margin numeric not null default 60,
  stock_warning_percent numeric not null default 20,
  settings jsonb not null default '{}'::jsonb,
  pin_hash text,
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  transaction_id text,
  payment_type text,
  status text not null default 'PENDING',
  raw_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.businesses (id, name, receipt_name, language)
values ('48284814-3993-4719-8dcd-f8d80101250a', 'Street Coffee', 'Street Coffee', 'id')
on conflict (id) do nothing;

insert into public.pos_state (store_key, state, updated_at)
values (
  'street-coffee-main',
  jsonb_build_object(
    'businessSettings', jsonb_build_object(
      'name', 'Street Coffee',
      'receiptName', 'Street Coffee',
      'whatsapp', '',
      'address', '',
      'showNameOnReceipt', true
    ),
    'language', 'ID',
    'appSettings', jsonb_build_object(
      'payment', jsonb_build_object('cash', true, 'qris', true, 'transfer', true),
      'printer', jsonb_build_object('paper', '58mm', 'connection', 'Bluetooth'),
      'receipt', jsonb_build_object('thermal', true, 'digital', true, 'footer', 'Thank you for your order!'),
      'inventory', jsonb_build_object('weightUnit', 'gram', 'liquidUnit', 'ml', 'warningPercent', 20, 'defaultMargin', 60),
      'operations', jsonb_build_object('defaultCashStart', 200000),
      'appearance', jsonb_build_object('theme', 'light'),
      'cashier', jsonb_build_object('name', 'Satyr')
    )
  ),
  now()
)
on conflict (store_key) do nothing;

alter table public.pos_state enable row level security;
alter table public.businesses enable row level security;
alter table public.payments enable row level security;

drop policy if exists "pos state read" on public.pos_state;
drop policy if exists "pos state write" on public.pos_state;
create policy "pos state read" on public.pos_state
  for select to anon, authenticated using (true);
create policy "pos state write" on public.pos_state
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "businesses read" on public.businesses;
drop policy if exists "businesses write" on public.businesses;
create policy "businesses read" on public.businesses
  for select to anon, authenticated using (true);
create policy "businesses write" on public.businesses
  for update to anon, authenticated using (true) with check (true);

drop policy if exists "payments read" on public.payments;
drop policy if exists "payments write" on public.payments;
create policy "payments read" on public.payments
  for select to anon, authenticated using (true);
create policy "payments write" on public.payments
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.pos_state to anon, authenticated;
grant select, update on public.businesses to anon, authenticated;
grant select, insert, update, delete on public.payments to anon, authenticated;
grant all on public.payments to service_role;

-- Keep the PIN from the existing cloud state. This line only verifies its location.
select store_key, state->'appSettings'->'security'->>'pinHash' as pin_hash, updated_at
from public.pos_state
where store_key = 'street-coffee-main';
