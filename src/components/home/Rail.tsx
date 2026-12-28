"use client";
import { useRef } from "react";
import { productOf } from "@/lib/catalogue";
import { useCatalogue } from "../Catalogue";
import { ProductCard } from "../ProductCard";
import { RoomLink } from "../PageTransition";

const picks = ["genda", "kinara", "subah", "dhoop", "lehariya", "chaukhana", "boond", "patti"];

export function Rail() {
  const products = useCatalogue();
  const track = useRef<HTMLUListElement>(null);
  const move = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.7, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const arrow = "hatch grid size-12 place-items-center text-xl";
  return (
    <section className="bg-paper py-24 md:py-36">
      <div className="gutter mb-10 flex items-end justify-between gap-6 md:mb-14">
        <h2 className="max-w-[11ch] text-[clamp(2.6rem,5.6vw,5.75rem)]">A few to begin with</h2>
        <div className="hidden gap-2 md:flex">
          <button type="button" className={arrow} onClick={() => move(-1)} aria-label="Scroll back">←</button>
          <button type="button" className={arrow} onClick={() => move(1)} aria-label="Scroll forward">→</button>
        </div>
      </div>
      <ul ref={track} className="no-bar gutter flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[clamp(1.125rem,4vw,4rem)] md:gap-6">
        {picks.flatMap((slug) => productOf(products, slug) ?? []).map((p) => <li key={p.slug} className="w-[72vw] max-w-[23rem] shrink-0 snap-start"><ProductCard product={p} sizes="(min-width: 640px) 23rem, 72vw" /></li>)}
      </ul>
      <div className="gutter mt-12"><RoomLink href="/shop" label="Every design" className="thread text-lg">Shop all {products.length} designs</RoomLink></div>
    </section>
  );
}
