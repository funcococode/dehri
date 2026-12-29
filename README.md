# Dehri

Storefront for Dehri: cushion covers, sofa throws, bedsheets and curtains.
Next.js (App Router), Tailwind CSS, Framer Motion and GSAP.

```
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Where things are

- `src/lib/products.ts`: reads the products from Supabase. `useCatalogue()` in `src/components/Catalogue.tsx` hands them to client components.
- `supabase/`: the tables (`migrations/`) and the sample products (`seed.sql`).
- `src/data/products.json`: the same sample products. The site shows these only while Supabase is not connected; `npm run render` draws from them. **All of it is sample data.**
- `src/lib/catalogue.ts`: the four categories, their names and copy.
- `src/components/PageTransition.tsx`: the page transition, broad pen strokes that fill the screen and clear again. Use `RoomLink` instead of `next/link` so links use it.
- `src/components/home/`: the home page sections, in order: `Opening`, `Folio`, `FabricWall`, `Rail`.
- `src/components/Header.tsx`: the header and the layered menu that drops from the top. `Footer.tsx` is the footer.
- `src/components/penGL.ts`: the shaders that draw the opening scene and the pen strokes. The accent colour is `madder` in `globals.css`; `ink-room-*-accent.webp` marks what is drawn in it.
- `src/lib/bag.ts`: the bag, saved in the browser and, once someone logs in, to their account through `src/app/api/bag/route.ts`.
- `src/lib/wishlist.ts`: the wishlist, a product in one colour. Kept the same way as the bag, through `src/app/api/wishlist/route.ts`. The hearts and the page are in `src/components/Wishlist.tsx`.
- `src/app/account/`: log in, register, forgotten password and the account page. `actions.ts` does the work; `src/components/Account.tsx` is the forms. `src/app/auth/confirm/route.ts` is where the links in emails land.

## Products in Supabase

To connect a project:

1. Create a Supabase project (Mumbai region, free plan).
2. In its SQL Editor, run the files in `supabase/migrations/` in order, then `supabase/seed.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Restart `npm run dev`.
4. Add the same two variables in Vercel (Settings > Environment Variables), then redeploy.

Edit products in the Supabase Table Editor; the site follows about a minute later. Prices are whole rupees, and a size's `price_add` is added to the product's price.
Untick `published` to hide a product. A product needs at least one size and one colour to appear.
The public key can only read published products. A new product or colour also needs its pictures in `public/images`, as below.

## Accounts in Supabase

Accounts use Supabase Auth with email and password. The session is kept in cookies that only the server reads, so no extra settings are needed in Vercel. In the Supabase dashboard:

1. SQL Editor: run `supabase/migrations/20261228173000_bag.sql`. Until then people can log in, but bags stay on their device. Then run `20261229100000_wishlist.sql` in the same folder, which does the same for wishlists.
2. Authentication > URL Configuration: set the Site URL to the live address, and add `https://<live address>/**` and `http://localhost:3000/**` as redirect URLs.
3. Authentication > Emails > SMTP Settings: connect an email service. Without one, Supabase only emails members of your own Supabase team, so customers can't register or reset a password.
4. Authentication > Emails > Templates: paste `supabase/templates/confirm-signup.html` and `reset-password.html`. With these the links work on any device; the standard ones only work in the browser that asked.
5. Google login: Authentication > Sign In / Providers > Google. Make a Web OAuth client in the [Google Cloud console](https://console.cloud.google.com/auth/clients) with the callback address Supabase shows there as its redirect URI, then paste its client ID and secret into Supabase, never into this project. The button appears on the live site about a minute after Google is switched on, and always shows under `npm run dev`.

## Product images

Images live in `public/images` as `photo-<product>-<colour>.webp` and `photo-<product>-<colour>-detail.webp` (1440 × 1800).
They are 3D renders, not photographs. To use real photos, save them under the same names.

Every picture also has an engraved version, `pen-<product>-<colour>.webp`, plus `-large` and `-detail` cuts. They are made from the same 3D scenes by `tools/render/ink.js`, so a real photo would need its engraving made separately.
`ink-room-*` is the opening scene and `plate-*` are the white-on-black plates.

To redraw after changing a pattern or colour: `npm run render`, open http://localhost:4600 and press "Render everything" (several minutes, needs a GPU).

## Not built yet

Payments and checkout, orders, stock, and an admin of our own for editing products.
Motion is reduced automatically for visitors who ask their device for it.

`archive/` (on this computer only, not in git) holds copies of earlier designs: curtains, watercolour, moving cloth, pen and ink before the accent colour, and the thread version.
