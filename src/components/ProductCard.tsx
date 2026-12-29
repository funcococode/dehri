"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { colourOf, image, ink, money, type Product } from "@/lib/catalogue";
import { RoomLink } from "./PageTransition";
import { Swatches } from "./Swatches";
import { WishHeart } from "./Wishlist";

const ease = [0.62, 0.05, 0.12, 1] as const;

/** Each picture arrives as a pen drawing and is then filled by the real cloth. Point at it for a close view. */
export function ProductCard({ product: p, initial, sizes, eager }: { product: Product; initial?: string; sizes: string; eager?: boolean }) {
  const [id, setId] = useState(initial ?? p.colours[0].id);
  const [near, setNear] = useState(false);
  const c = colourOf(p, id);
  const href = `/product/${p.slug}?colour=${c.id}`;
  return (
    <motion.article initial="drawn" whileInView="real" viewport={{ once: true, amount: 0.3 }} className="group relative" onPointerEnter={(e) => { if (e.pointerType === "mouse") setNear(true); }}>
      <RoomLink href={href} label={p.name} tabIndex={-1} aria-hidden className="relative block aspect-[4/5] overflow-hidden border border-ink/25 transition-colors duration-500 group-hover:border-madder">
        <Image src={ink(p.slug, p.colours[0].id)} alt="" fill sizes={sizes} loading={eager ? "eager" : "lazy"} className="inked object-cover" />
        <motion.div className="absolute inset-0" variants={{ drawn: { clipPath: "inset(0% 100% 0% 0%)" }, real: { clipPath: "inset(0% 0% 0% 0%)" } }} transition={{ duration: 0.9, delay: 0.25, ease }}>
          <AnimatePresence initial={false}>
            <motion.div key={c.id} className="absolute inset-0" initial={{ clipPath: "inset(0% 100% 0% 0%)" }} animate={{ clipPath: "inset(0% 0% 0% 0%)" }} exit={{ opacity: 0.99 }} transition={{ duration: 0.65, ease }}>
              <Image src={image(p.slug, c.id)} alt="" fill sizes={sizes} loading={eager ? "eager" : "lazy"} className="object-cover" />
              {near && <Image src={image(p.slug, c.id, true)} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </RoomLink>
      <WishHeart wish={{ slug: p.slug, colour: c.id }} name={`${p.name}, ${c.name},`} />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 pt-4">
        <h3 className="text-2xl leading-tight md:text-[1.75rem]"><RoomLink href={href} label={p.name}>{p.name}</RoomLink></h3>
        <span className="tabular-nums">{money(p.price)}</span>
      </div>
      <p className="text-ink/75">{p.fabric}</p>
      <div className="-ml-2 pt-1"><Swatches product={p} value={c.id} onChange={setId} small /></div>
    </motion.article>
  );
}
