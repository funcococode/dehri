"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { bag, useBag } from "@/lib/bag";
import { colourOf, image, money, productOf, type Product } from "@/lib/catalogue";
import { useWished, useWishlist, wishKey, wishlist, type Wish } from "@/lib/wishlist";
import { useCatalogue } from "./Catalogue";
import { RoomLink } from "./PageTransition";

const ease = [0.62, 0.05, 0.12, 1] as const;

/** A heart in one pen line, filled with the accent once saved. */
export function Heart({ full, className = "size-6" }: { full?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20.2C7.4 16.6 3.3 13.2 3.3 8.9c0-2.8 2-4.8 4.5-4.8 1.9 0 3.4 1.1 4.3 3 .8-1.9 2.3-3 4.2-3 2.5 0 4.4 2 4.4 4.7 0 4.4-4.2 7.9-8.7 11.4Z" className={`transition-[fill] duration-300 ${full ? "fill-madder stroke-madder" : ""}`} />
    </svg>
  );
}

/** The heart on a product picture. */
export function WishHeart({ wish, name }: { wish: Wish; name: string }) {
  const on = useWished(wish);
  return (
    <motion.button type="button" aria-pressed={on} aria-label={`Save ${name} to wishlist`} onClick={() => wishlist.toggle(wish)} whileTap={{ scale: 0.88 }} className="absolute top-2 right-2 z-10 grid size-11 place-items-center border border-ink/25 bg-paper transition-colors hover:border-madder">
      <Heart full={on} />
    </motion.button>
  );
}

/** The same, in words, for the product page. */
export function WishButton({ wish }: { wish: Wish }) {
  const on = useWished(wish);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6">
      <button type="button" aria-pressed={on} aria-label="Save to wishlist" onClick={() => wishlist.toggle(wish)} className="group flex h-11 items-center gap-2.5">
        <Heart full={on} /><span className="thread">{on ? "Saved" : "Save to wishlist"}</span>
      </button>
      {on && <RoomLink href="/wishlist" label="Your wishlist" className="thread">See your wishlist</RoomLink>}
    </div>
  );
}

export function WishlistLink() {
  const { count } = useWishlist();
  return (
    <RoomLink href="/wishlist" label="Your wishlist" aria-label={`Your wishlist, ${count} ${count === 1 ? "design" : "designs"}`} className="flex items-center gap-1 p-2 leading-6">
      <Heart full={count > 0} />{count > 0 && <span className="text-madder tabular-nums max-sm:hidden">{count}</span>}
    </RoomLink>
  );
}

function Saved({ product: p, wish }: { product: Product; wish: Wish }) {
  const c = colourOf(p, wish.colour), href = `/product/${p.slug}?colour=${c.id}`;
  const [size, setSize] = useState(p.sizes[0].label);
  const chosen = p.sizes.find((s) => s.label === size) ?? p.sizes[0];
  const move = () => { bag.add({ slug: p.slug, colour: c.id, size: chosen.label, qty: 1 }); wishlist.toggle(wish); };
  return (
    <article className="group flex h-full flex-col">
      <RoomLink href={href} label={p.name} tabIndex={-1} aria-hidden className="relative block aspect-[4/5] overflow-hidden border border-ink/25 transition-colors duration-500 group-hover:border-madder">
        <Image src={image(p.slug, c.id)} alt="" fill sizes="(min-width: 1024px) 23vw, 48vw" className="object-cover" />
      </RoomLink>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 pt-4">
        <h2 className="text-2xl leading-tight md:text-[1.75rem]"><RoomLink href={href} label={p.name}>{p.name}</RoomLink></h2>
        <span className="tabular-nums">{money(p.price + chosen.add)}</span>
      </div>
      <p className="mb-4 text-ink/75">{c.name}</p>
      <div className="mt-auto grid gap-2">
        {p.sizes.length > 1 ? (
          <select value={chosen.label} onChange={(e) => setSize(e.target.value)} aria-label={`Size for ${p.name}`} className="h-11 w-full min-w-0 border border-ink/40 bg-paper px-2">
            {p.sizes.map((s) => <option key={s.label}>{s.label}</option>)}
          </select>
        ) : <p className="flex h-11 items-center">{chosen.label}</p>}
        <button type="button" onClick={move} aria-label={`Move ${p.name}, ${c.name}, to bag`} className="hatch-solid h-12 px-2">Move to bag</button>
        <button type="button" onClick={() => wishlist.toggle(wish)} aria-label={`Remove ${p.name}, ${c.name}`} className="h-11 justify-self-start"><span className="thread">Remove</span></button>
      </div>
    </article>
  );
}

export function WishlistPage() {
  const { items, count, saved } = useWishlist();
  const { user } = useBag();
  const products = useCatalogue();
  return (
    <div className="pb-32">
      {count === 0 ? (
        <>
          <p className="mb-8 max-w-[32ch] text-2xl leading-snug">Nothing saved yet. Press the heart on anything you like and it will wait for you here.</p>
          <RoomLink href="/shop" label="Every design" className="hatch-solid inline-block px-8 py-4">Shop all</RoomLink>
        </>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-12 md:grid-cols-3 md:gap-x-6 md:gap-y-16 lg:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((w) => (
              <motion.li key={wishKey(w)} layout="position" exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, ease }}><Saved product={productOf(products, w.slug)!} wish={w} /></motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {saved ? <p className="mt-12 text-ink/75">Your wishlist is saved to your account.</p> : (
        <p className="mt-12 text-ink/75">Your wishlist is saved on this device.{user === null && <> <RoomLink href="/account/login?next=/wishlist" label="Log in" className="thread">Log in</RoomLink> to keep it on all of them.</>}</p>
      )}
    </div>
  );
}
