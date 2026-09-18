-- ============================================
-- Mis Gastos - Esquema de Supabase
-- Ejecuta este fichero en: Dashboard > SQL Editor > New query
-- Puedes ejecutarlo varias veces sin romper nada.
-- ============================================

create extension if not exists pgcrypto;

-- ============================================
-- PERFILES: cada usuario nace con saldo inicial 0
-- ============================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  initial_balance numeric(12, 2) not null default 0,
  monthly_budget numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Añade el presupuesto mensual a bases de datos ya creadas.
alter table public.profiles
  add column if not exists monthly_budget numeric(12, 2);

-- Límites de gasto por categoría ({"Ocio": 100, ...}).
alter table public.profiles
  add column if not exists category_budgets jsonb;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

-- Necesario para el upsert (updateProfile): Postgres
-- comprueba la policy de INSERT incluso al actualizar filas.
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Crea el perfil automáticamente cuando alguien se registra
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Crea perfiles para los usuarios que ya existían antes del trigger
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- ============================================
-- MOVIMIENTOS (ingresos y gastos)
-- ============================================

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  description text,
  category text,
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated using (auth.uid() = user_id);

-- Consultas rápidas por usuario y fecha
create index if not exists transactions_user_created_idx
  on public.transactions (user_id, created_at desc);

-- Realtime: para que la app reciba cambios en vivo.
-- Actívalo sin SQL: Dashboard > Database > Replication
--   > Supabase Realtime > toggle de la tabla "transactions".
-- El "replica identity full" es necesario para que realtime
-- entregue los datos completos de cada cambio.
alter table public.transactions replica identity full;