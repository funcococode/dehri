-- The bag of a customer who is logged in. Guests' bags stay in their browser.
-- Each customer can only see and change their own.

create table public.cart_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- No key straight to products: the two below cover it, and a third would make the API refuse the shop's product query.
  product_slug text not null,
  colour_id text not null,
  size_label text not null,
  qty integer not null check (qty between 1 and 20),
  added_at timestamptz not null default now(),
  primary key (user_id, product_slug, colour_id, size_label),
  foreign key (product_slug, colour_id) references public.product_colours (product_slug, id) on update cascade on delete cascade,
  foreign key (product_slug, size_label) references public.product_sizes (product_slug, label) on update cascade on delete cascade
);
create index on public.cart_items (product_slug, colour_id);
create index on public.cart_items (product_slug, size_label);

alter table public.cart_items enable row level security;
create policy "Customers manage their own bag" on public.cart_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.cart_items from anon, authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant all on public.cart_items to service_role;

-- Adds a guest's bag to the account at login. Where both have the same thing the larger
-- quantity wins, so running it twice changes nothing. Lines no longer on sale are skipped.
create function public.merge_bag(lines jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.cart_items (product_slug, colour_id, size_label, qty, added_at)
  select c.product_slug, c.id, s.label, max(l.qty), now() - min(l.n) * interval '1 millisecond'
  from (
    select e ->> 'slug' as slug, e ->> 'colour' as colour, e ->> 'size' as size, least(20, greatest(1, (e ->> 'qty')::integer)) as qty, n
    from jsonb_array_elements(lines) with ordinality as t (e, n)
  ) l
  join public.product_colours c on c.product_slug = l.slug and c.id = l.colour
  join public.product_sizes s on s.product_slug = l.slug and s.label = l.size
  group by c.product_slug, c.id, s.label
  on conflict (user_id, product_slug, colour_id, size_label)
  do update set qty = greatest(public.cart_items.qty, excluded.qty);
$$;
revoke execute on function public.merge_bag(jsonb) from public, anon;
grant execute on function public.merge_bag(jsonb) to authenticated, service_role;
