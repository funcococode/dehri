"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { bag, keyOf, unitPrice, useBag, type Line } from "@/lib/bag";
import { colourOf, image, money, productOf } from "@/lib/catalogue";
import { useCatalogue } from "./Catalogue";
import { RoomLink } from "./PageTransition";
import { useDialog } from "./useDialog";

const ease = [0.62, 0.05, 0.12, 1] as const;

export function BagLines({ lines }: { lines: Line[] }) {
  const products = useCatalogue();
  return (
    <ul>
      <AnimatePresence initial={false}>
        {lines.map((l) => {
          const p = productOf(products, l.slug)!, c = colourOf(p, l.colour), k = keyOf(l), href = `/product/${p.slug}?colour=${c.id}`;
          return (
            <motion.li key={k} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease }} className="overflow-hidden">
              <div className="flex gap-4 border-b border-ink/25 py-5">
                <RoomLink href={href} label={p.name} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden border border-ink/25">
                  <Image src={image(p.slug, c.id)} alt="" fill sizes="96px" className="object-cover" />
                </RoomLink>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-baseline justify-between gap-3">
                    <RoomLink href={href} label={p.name} className="font-display text-2xl leading-tight">{p.name}</RoomLink>
                    <span className="tabular-nums">{money(unitPrice(p, l) * l.qty)}</span>
                  </div>
                  <p className="text-[0.95rem] leading-snug text-ink/75">{c.name}<br />{l.size}</p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <Stepper qty={l.qty} label={p.name} onChange={(q) => bag.setQty(k, q)} min={0} />
                    <button type="button" onClick={() => bag.setQty(k, 0)} className="thread text-[0.95rem]" aria-label={`Remove ${p.name}, ${c.name}`}>Remove</button>
                  </div>
                </div>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

export function Stepper({ qty, onChange, label, min = 1 }: { qty: number; onChange: (n: number) => void; label: string; min?: number }) {
  const b = "grid size-11 place-items-center text-xl leading-none disabled:opacity-35";
  return (
    <div className="inline-flex items-center border border-ink/40">
      <button type="button" className={b} disabled={qty <= min} onClick={() => onChange(qty - 1)} aria-label={`One fewer ${label}`}>−</button>
      <span className="min-w-6 text-center tabular-nums" aria-live="polite">{qty}</span>
      <button type="button" className={b} disabled={qty >= 20} onClick={() => onChange(qty + 1)} aria-label={`One more ${label}`}>+</button>
    </div>
  );
}

export function BagDrawer() {
  const { lines, open, subtotal, count } = useBag();
  const panel = useRef<HTMLDivElement>(null);
  useDialog(open, bag.close, panel);
  useEffect(() => bag.start(), []);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div className="absolute inset-0 bg-ink/50" onClick={bag.close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} />
          <motion.aside ref={panel} role="dialog" aria-modal="true" aria-label="Your bag" tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-full max-w-[29rem] flex-col bg-paper outline-none"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.6, ease }}>
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <h2 className="text-4xl">Your bag</h2>
              <button type="button" onClick={bag.close} className="-mr-2 p-2">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-6">
              {count ? <BagLines lines={lines} /> : (
                <div className="py-10">
                  <p className="hand mb-6 max-w-[24ch] text-[1.3rem]">Nothing in here yet. Cushion covers are a good place to start.</p>
                  <RoomLink href="/shop/cushion-covers" label="Cushion covers" className="thread">See cushion covers</RoomLink>
                </div>
              )}
            </div>
            {count > 0 && (
              <div className="border-t border-ink/25 px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <p className="mb-4 flex justify-between text-xl"><span>Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></p>
                <RoomLink href="/bag" label="Your bag" className="hatch-solid block py-4 text-center">Review bag</RoomLink>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Where the bag is kept, and for guests how to keep it for good. */
function KeptWhere({ className }: { className: string }) {
  const { user, saved } = useBag();
  return saved ? <p className={className}>Your bag is saved to your account.</p> : (
    <p className={className}>Your bag is saved on this device.{user === null && <> <RoomLink href="/account/login?next=/bag" label="Log in" className="thread">Log in</RoomLink> to keep it on all of them.</>}</p>
  );
}

export function BagPage() {
  const { lines, subtotal, count } = useBag();
  if (!count) return (
    <div className="pb-32">
      <p className="mb-8 max-w-[30ch] text-2xl leading-snug">Your bag is empty. Anything you add stays here until you come back.</p>
      <RoomLink href="/shop" label="Every design" className="hatch-solid inline-block px-8 py-4">Shop all</RoomLink>
    </div>
  );
  return (
    <div className="grid gap-12 pb-32 lg:grid-cols-[1fr_24rem] lg:gap-24">
      <div className="border-t border-ink/25"><BagLines lines={lines} /></div>
      <div className="h-fit lg:sticky lg:top-28">
        <p className="flex justify-between border-b border-ink/25 pb-4 text-2xl"><span>Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></p>
        <p className="py-4 text-ink/75">Delivery and taxes are worked out at checkout.</p>
        <button type="button" disabled aria-describedby="soon" className="w-full border border-ink/40 py-4 text-ink/70">Checkout</button>
        <p id="soon" className="pt-4 text-ink/75">Online checkout isn’t open yet.</p>
        <KeptWhere className="pt-2 text-ink/75" />
      </div>
    </div>
  );
}
