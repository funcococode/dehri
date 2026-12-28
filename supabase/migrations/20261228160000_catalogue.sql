-- The Dehri catalogue: products, their sizes and their colours.
-- Shoppers can read published products. Nobody can write with the public key;
-- edit in the Supabase dashboard.

create table public.products (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  category text not null check (category in ('cushion-covers', 'sofa-throws', 'bedsheets', 'curtains')),
  price integer not null check (price > 0), -- whole rupees, for the smallest size
  fabric text not null,
  blurb text not null,
  care text not null,
  includes text not null,
  position integer not null default 1000, -- order in the shop, lowest first
  published boolean not null default true
);
comment on column public.products.price is 'Whole rupees. A size''s price_add is added to this.';
comment on column public.products.published is 'Untick to hide the product from the shop.';

create table public.product_sizes (
  product_slug text not null references public.products (slug) on update cascade on delete cascade,
  label text not null,
  price_add integer not null default 0 check (price_add >= 0), -- whole rupees on top of the product price
  position integer not null default 0,
  primary key (product_slug, label)
);

create table public.product_colours (
  product_slug text not null references public.products (slug) on update cascade on delete cascade,
  id text not null check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- also part of the image file name
  name text not null,
  family text not null check (family in ('Red', 'Pink', 'Yellow', 'Green', 'Blue', 'Purple', 'Neutral')),
  base text not null check (base ~ '^#[0-9A-Fa-f]{6}$'),
  accent text not null check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  third text not null check (third ~ '^#[0-9A-Fa-f]{6}$'),
  wall text not null check (wall ~ '^#[0-9A-Fa-f]{6}$'),
  position integer not null default 0,
  primary key (product_slug, id)
);

alter table public.products enable row level security;
alter table public.product_sizes enable row level security;
alter table public.product_colours enable row level security;

create policy "Published products are public" on public.products
  for select to anon, authenticated using (published);
create policy "Sizes of published products are public" on public.product_sizes
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.slug = product_slug and p.published));
create policy "Colours of published products are public" on public.product_colours
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.slug = product_slug and p.published));

-- Spelled out so it does not depend on the project's default grants.
revoke all on public.products, public.product_sizes, public.product_colours from anon, authenticated;
grant select on public.products, public.product_sizes, public.product_colours to anon, authenticated;
grant all on public.products, public.product_sizes, public.product_colours to service_role;
