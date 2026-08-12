-- ============================================================
-- Shopfront e-commerce schema for Supabase (Postgres)
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- 1. PROFILES (extends auth.users with app-specific data)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  telegram_id bigint unique,
  telegram_username text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- If you already ran this schema before, bring profiles up to date:
alter table public.profiles add column if not exists telegram_id bigint unique;
alter table public.profiles add column if not exists telegram_username text;
alter table public.profiles add column if not exists avatar_url text;

-- Auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role, telegram_id, telegram_username, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    'customer',
    nullif(new.raw_user_meta_data->>'telegram_id', '')::bigint,
    new.raw_user_meta_data->>'telegram_username',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

-- 3. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  images text[] not null default '{}',
  category_id uuid references public.categories(id) on delete set null,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- If you already ran this schema before these columns existed, this
-- brings an existing database up to date without re-running everything:
alter table public.products add column if not exists images text[] not null default '{}';
alter table public.products add column if not exists is_featured boolean not null default false;

-- 4. PRODUCT VARIANTS (size / color combinations)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text,
  color text,
  sku text,
  price_override numeric(10,2),
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

-- 5. ORDERS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  total numeric(10,2) not null default 0,
  shipping_name text,
  shipping_address text,
  shipping_city text,
  shipping_postal_code text,
  shipping_phone text,
  created_at timestamptz not null default now()
);

-- 6. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text,
  quantity integer not null check (quantity > 0),
  price numeric(10,2) not null
);

-- If you already ran this schema before, bring order_items up to date:
alter table public.order_items add column if not exists variant_id uuid references public.product_variants(id) on delete set null;
alter table public.order_items add column if not exists variant_label text;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- PROFILES policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- CATEGORIES policies (public read, admin write)
create policy "Anyone can view categories"
  on public.categories for select
  using (true);

create policy "Admins can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS policies (public read active products, admin full access)
create policy "Anyone can view active products"
  on public.products for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCT VARIANTS policies (public read, admin write)
create policy "Anyone can view product variants"
  on public.product_variants for select
  using (true);

create policy "Admins can manage product variants"
  on public.product_variants for all
  using (public.is_admin())
  with check (public.is_admin());

-- ORDERS policies (customers see only their own, admins see all)
create policy "Users can view their own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users can create their own orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

create policy "Admins can update any order"
  on public.orders for update
  using (public.is_admin());

-- ORDER ITEMS policies
create policy "Users can view items of their own orders"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
      and (orders.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Users can insert items into their own orders"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
      and orders.user_id = auth.uid()
    )
  );

-- ============================================================
-- SEED DATA (sample categories + products, optional)
-- ============================================================

insert into public.categories (name, slug) values
  ('Apparel', 'apparel'),
  ('Footwear', 'footwear'),
  ('Accessories', 'accessories')
on conflict (slug) do nothing;

insert into public.products (name, slug, description, price, image_url, images, category_id, stock, is_featured)
select
  'Classic Canvas Jacket', 'classic-canvas-jacket',
  'A durable canvas jacket built for everyday wear, lined with soft brushed cotton.',
  89.00, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600',
  array[
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800',
    'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800'
  ],
  (select id from public.categories where slug = 'apparel'), 25, true
where not exists (select 1 from public.products where slug = 'classic-canvas-jacket');

insert into public.products (name, slug, description, price, image_url, images, category_id, stock, is_featured)
select
  'Trail Runner Sneakers', 'trail-runner-sneakers',
  'Lightweight sneakers with responsive cushioning for city streets and light trails.',
  64.50, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
  array[
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
    'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800',
    'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800'
  ],
  (select id from public.categories where slug = 'footwear'), 40, true
where not exists (select 1 from public.products where slug = 'trail-runner-sneakers');

insert into public.products (name, slug, description, price, image_url, images, category_id, stock)
select
  'Leather Card Wallet', 'leather-card-wallet',
  'Slim full-grain leather wallet with room for six cards and folded bills.',
  32.00, 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600',
  array[
    'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800'
  ],
  (select id from public.categories where slug = 'accessories'), 60
where not exists (select 1 from public.products where slug = 'leather-card-wallet');

-- Sample size/color variants
insert into public.product_variants (product_id, size, color, sku, stock)
select p.id, s.size, null, 'JACKET-' || s.size, 8
from public.products p, (values ('S'), ('M'), ('L'), ('XL')) as s(size)
where p.slug = 'classic-canvas-jacket'
and not exists (
  select 1 from public.product_variants v where v.product_id = p.id and v.size = s.size
);

insert into public.product_variants (product_id, size, color, sku, stock)
select p.id, s.size, null, 'SNEAKER-' || s.size, 10
from public.products p, (values ('8'), ('9'), ('10'), ('11')) as s(size)
where p.slug = 'trail-runner-sneakers'
and not exists (
  select 1 from public.product_variants v where v.product_id = p.id and v.size = s.size
);

-- ============================================================
-- Make yourself an admin (run manually after creating your account):
--
-- update public.profiles set role = 'admin' where id =
--   (select id from auth.users where email = 'you@example.com');
-- ============================================================
