# Dehri

Storefront for Dehri: cushion covers, sofa throws, bedsheets and curtains.
Next.js (App Router), Tailwind CSS, Framer Motion and GSAP.

```
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Where things are

- `src/data/products.json`: every product, price, size and colour. **All of it is sample data.** Prices are in rupees; a size's `add` is added to the base price.
- `src/lib/catalogue.ts`: the four categories, their names and copy.
- `src/components/PageTransition.tsx`: the page transition, broad pen strokes that fill the screen and clear again. Use `RoomLink` instead of `next/link` so links use it.
- `src/components/home/`: the home page sections, in order: `Opening`, `Folio`, `FabricWall`, `Rail`.
- `src/components/Header.tsx`: the header and the layered menu that drops from the top. `Footer.tsx` is the footer.
- `src/components/penGL.ts`: the shaders that draw the opening scene and the pen strokes. The accent colour is `madder` in `globals.css`; `ink-room-*-accent.webp` marks what is drawn in it.
- `src/lib/bag.ts`: the bag, saved in the browser's local storage.

## Product images

Images live in `public/images` as `photo-<product>-<colour>.webp` and `photo-<product>-<colour>-detail.webp` (1440 × 1800).
They are 3D renders, not photographs. To use real photos, save them under the same names.

Every picture also has an engraved version, `pen-<product>-<colour>.webp`, plus `-large` and `-detail` cuts. They are made from the same 3D scenes by `tools/render/ink.js`, so a real photo would need its engraving made separately.
`ink-room-*` is the opening scene and `plate-*` are the white-on-black plates.

To redraw after changing a pattern or colour: `npm run render`, open http://localhost:4600 and press "Render everything" (several minutes, needs a GPU).

## Not built yet

Payments and checkout, accounts, stock, and an admin for editing products.
Motion is reduced automatically for visitors who ask their device for it.

`archive/` (on this computer only, not in git) holds copies of earlier designs: curtains, watercolour, moving cloth, pen and ink before the accent colour, and the thread version.
