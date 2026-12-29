-- The wishlist of a customer who is logged in. Guests' wishlists stay in their browser.
-- Each customer can only see and change their own.

create table public.wishlist_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- One key, to the colour only: a second one to products or sizes would make the API refuse the shop's product query.
  product_slug text not null,
  colour_id text not null,
  added_at timestamptz not null default now(),
  primary key (user_id, product_slug, colour_id),
  foreign key (product_slug, colour_id) references public.product_colours (product_slug, id) on update cascade on delete cascade
);
create index on public.wishlist_items (product_slug, colour_id);

alter table public.wishlist_items enable row level security;
create policy "Customers manage their own wishlist" on public.wishlist_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.wishlist_items from anon, authenticated;
grant select, insert, update, delete on public.wishlist_items to authenticated;
grant all on public.wishlist_items to service_role;
