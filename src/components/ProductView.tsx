"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { bag } from "@/lib/bag";
import { colourOf, money, roomOf, type Product } from "@/lib/catalogue";
import { useCatalogue } from "./Catalogue";
import { RoomLink } from "./PageTransition";
import { Plate } from "./Plate";
import { ProductCard } from "./ProductCard";
import { RoomTitle } from "./RoomTitle";
import { Stepper } from "./Bag";
import { Swatches } from "./Swatches";
import { WishButton } from "./Wishlist";

export function ProductFromUrl({ product }: { product: Product }) {
  return <ProductView product={product} colourId={useSearchParams().get("colour")} />;
}

export function ProductView({ product: p, colourId }: { product: Product; colourId?: string | null }) {
  const c = colourOf(p, colourId);
  const room = roomOf(p.category)!;
  const [size, setSize] = useState(p.sizes[0].label);
  const [qty, setQty] = useState(1);
  const price = p.price + p.sizes.find((s) => s.label === size)!.add;
  // Next keeps useSearchParams in step with the native history API.
  const setColour = (id: string) => history.replaceState(null, "", `?colour=${id}`);
  const add = () => bag.add({ slug: p.slug, colour: c.id, size, qty });
  const friends = useCatalogue().filter((q) => q.category !== p.category).flatMap((q) => { const m = q.colours.find((k) => k.family === c.family); return m ? [{ q, m }] : []; })
    .filter((x, i, all) => all.findIndex((y) => y.q.category === x.q.category) === i);

  return (
    <div>
      <div className="grid lg:grid-cols-[1.25fr_1fr]">
        <div className="no-bar flex snap-x snap-mandatory overflow-x-auto border-ink/25 pt-16 md:pt-20 lg:block lg:overflow-visible lg:border-r" role="region" aria-label="Product images" tabIndex={0}>
          {[false, true].map((detail) => (
            <div key={String(detail)} className="w-[88vw] shrink-0 snap-start border-b border-ink/25 max-lg:border-r sm:w-[62vw] lg:w-full">
              <Plate product={p} colour={c} detail={detail} eager={!detail} alt={detail ? `Close view of the ${p.name} cloth in ${c.name}` : `${p.name} ${room.one.toLowerCase()} in ${c.name}`} />
            </div>
          ))}
        </div>

        <div className="gutter pt-8 pb-16 lg:pt-32">
          <div className="lg:sticky lg:top-24">
            <RoomLink href={`/shop/${room.slug}`} label={room.name} className="thread">{room.name}</RoomLink>
            <RoomTitle className="mt-4 text-[clamp(3.4rem,6.5vw,6.75rem)]">{p.name}</RoomTitle>
            <p className="hand mt-4 max-w-[34ch] text-[1.25rem]">{p.blurb}</p>
            <p className="mt-6 text-2xl tabular-nums" aria-live="polite">{money(price)}</p>

            <div className="mt-7">
              <p>Colour: {c.name}</p>
              <div className="-ml-2"><Swatches product={p} value={c.id} onChange={setColour} /></div>
            </div>

            <fieldset className="mt-5">
              <legend className="mb-2">Size</legend>
              <div className="flex flex-wrap gap-2">
                {p.sizes.map((s) => (
                  <label key={s.label} className="hatch cursor-pointer px-5 py-3 leading-tight has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
                    <input type="radio" name="size" value={s.label} checked={size === s.label} onChange={() => setSize(s.label)} className="sr-only" />{s.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-8 flex max-w-lg items-center gap-3">
              <Stepper qty={qty} onChange={setQty} label={p.name} />
              <motion.button type="button" onClick={add} whileTap={{ scale: 0.98 }} className="hatch-solid h-14 flex-1 px-6 text-lg">Add to bag</motion.button>
            </div>
            <WishButton wish={{ slug: p.slug, colour: c.id }} />

            <dl className="mt-10 max-w-lg border-t border-ink/25">
              {[["Fabric", p.fabric], ["In the box", p.includes], ["Care", p.care]].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-ink/25 py-4"><dt>{k}</dt><dd className="text-ink/80">{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {friends.length > 0 && (
        <section className="gutter border-t border-ink/25 py-20 md:py-32">
          <h2 className="mb-10 max-w-[14ch] text-[clamp(2.4rem,5vw,5rem)] md:mb-14">Goes with {c.name}</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-6">
            {friends.map(({ q, m }) => <li key={q.slug}><ProductCard key={m.id} product={q} initial={m.id} sizes="(min-width: 768px) 30vw, 48vw" /></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
