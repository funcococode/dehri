"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { image, ink, money, productOf } from "@/lib/catalogue";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useCatalogue } from "../Catalogue";
import { RoomLink } from "../PageTransition";

const bolts: [string, string][] = [["parda", "lac"], ["lehar", "genda"], ["bageecha", "raat"], ["jaal", "neem"], ["lehariya", "rani"], ["chaukhana", "samundar"], ["patti", "sarson"], ["genda", "raat"]];

/** Lengths of cloth side by side. Pull one open to see what it becomes. */
export function FabricWall() {
  const [open, setOpen] = useState(2);
  const root = useRef<HTMLElement>(null);
  const products = useCatalogue();
  // a bolt whose product or colour is off sale is left out
  const shown = bolts.flatMap(([slug, id]) => { const p = productOf(products, slug), c = p?.colours.find((k) => k.id === id); return p && c ? [{ p, c }] : []; });
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from("[data-bolt]", { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, stagger: 0.06, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger: { trigger: "[data-wall]", start: "top 75%" } });
    });
  }, { scope: root });
  return (
    <section ref={root} className="relative bg-paper pt-24 md:pt-40">
      <div className="gutter mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-16">
        <h2 className="max-w-[12ch] text-[clamp(2.6rem,5.6vw,5.75rem)]">Start with the cloth</h2>
        <p className="hand max-w-[30ch] text-[1.2rem]">Pull a length open. If you like it up close, you’ll like it across the room.</p>
      </div>
      <div data-wall className="flex h-[46rem] flex-col divide-ink border-y border-ink max-md:divide-y md:h-[80svh] md:min-h-[34rem] md:flex-row md:divide-x">
        {shown.map(({ p, c }, i) => {
          const slug = p.slug, id = c.id, on = i === open;
          return (
            <div key={slug} data-bolt data-open={on} className="fabric-strip relative min-h-0 min-w-0 overflow-hidden" onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(i); }}>
              <Image src={ink(slug, id, "detail")} alt="" fill sizes="(min-width: 768px) 45vw, 100vw" quality={85} className="inked object-cover" />
              <Image src={image(slug, id, true)} alt="" fill sizes="(min-width: 768px) 45vw, 100vw" quality={85} className={`object-cover transition-opacity duration-700 ${on ? "" : "opacity-0"}`} />
              {!on && <button type="button" aria-label={`Open ${p.name} in ${c.name}`} className="absolute inset-0 -outline-offset-4" onClick={() => setOpen(i)} />}
              {on && (
                <RoomLink href={`/product/${slug}?colour=${id}`} label={p.name} className="absolute inset-0 flex items-end p-4 -outline-offset-4 md:p-6">
                  <span className="flex w-full items-baseline justify-between gap-6 border border-ink bg-paper px-5 py-3 whitespace-nowrap md:w-auto md:min-w-72">
                    <span><span className="font-display text-2xl">{p.name}</span> {c.name}</span>
                    <span className="tabular-nums">{money(p.price)}</span>
                  </span>
                </RoomLink>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
