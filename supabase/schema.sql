-- arsPOS production schema. Run this once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.pos_state (
  id uuid primary key default gen_random_uuid(),
  store_key text not null unique,
  state jsonb not null default '{}'::jsonb,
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

alter table public.pos_state enable row level security;
alter table public.payments enable row level security;

-- The POS browser uses the publishable/anon key only for optional state sync.
-- For production multi-user auth, replace these policies with auth.uid()-scoped policies.
drop policy if exists "pos state read" on public.pos_state;
drop policy if exists "pos state write" on public.pos_state;
drop policy if exists "payments read" on public.payments;
create policy "pos state read" on public.pos_state for select to anon, authenticated using (true);
create policy "pos state write" on public.pos_state for all to anon, authenticated using (true) with check (true);
create policy "payments read" on public.payments for select to anon, authenticated using (true);

grant select, insert, update, delete on public.pos_state to anon, authenticated;
grant select on public.payments to anon, authenticated;
grant all on public.payments to service_role;
