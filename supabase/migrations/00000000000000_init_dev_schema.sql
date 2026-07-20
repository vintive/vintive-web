-- Minimal dev schema for local development / demonstration.
-- Mirrors the tables/columns referenced by the app (profiles, product_slots, orders).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  shop_name text,
  owner_name text,
  phone text,
  instagram_id text,
  instagram_session jsonb,
  bot_status text default 'off',
  bank_name text,
  account_holder text,
  bank_account text,
  created_at timestamptz default now()
);

create table if not exists public.product_slots (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  slot_number int,
  name text,
  size text,
  price numeric,
  stock_qty int default 1,
  description text,
  image_url text,
  status text default 'active',
  reserved_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  product_id bigint,
  product_name text,
  buyer_name text,
  buyer_phone text,
  address text,
  detail_address text,
  total_price numeric,
  tracking_number text,
  status text default 'paid',
  created_at timestamptz default now()
);

grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.product_slots to anon, authenticated;
grant select, insert, update, delete on public.orders to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.product_slots enable row level security;
alter table public.orders enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "own slots" on public.product_slots;
create policy "own slots" on public.product_slots
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "own orders" on public.orders;
create policy "own orders" on public.orders
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Auto-create a profile row from signup metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, shop_name, owner_name, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'shop_name',
    new.raw_user_meta_data ->> 'owner_name',
    new.raw_user_meta_data ->> 'phone'
  ) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
