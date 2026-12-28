"use client";
import Image from "next/image";
import { useRef } from "react";
import { image, rooms } from "@/lib/catalogue";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useCatalogue } from "../Catalogue";
import { RoomLink } from "../PageTransition";

/** Four plates cut white on black. Point at one to see the real thing. */
export function Folio() {
  const root = useRef<HTMLElement>(null);
  const products = useCatalogue();
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from("[data-plate]", { "--draw": "0%", duration: 1.8, stagger: 0.16, ease: "power2.inOut", scrollTrigger: { trigger: root.current, start: "top 62%" } });
    });
  }, { scope: root });
  return (
    <section ref={root} aria-label="Shop by category" className="bg-ink pt-6 pb-20 text-paper md:pt-10 md:pb-32">
      <ul className="gutter grid grid-cols-2 lg:grid-cols-4">
        {rooms.map((r, i) => (
          <li key={r.slug} className={`border-paper/30 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
            <RoomLink href={`/shop/${r.slug}`} label={r.name} className="group relative flex h-full flex-col px-3 pt-3 pb-6 -outline-offset-4 md:px-6 md:pt-6 md:pb-9">
              <span className="absolute inset-0 bg-paper [clip-path:inset(100%_0_0_0)] transition-[clip-path] duration-700 ease-nib group-hover:[clip-path:inset(0)] group-focus-visible:[clip-path:inset(0)]" />
              <span data-plate className="relative block aspect-[4/5]" style={{ maskImage: "linear-gradient(100deg, #000 calc(var(--draw) * 1.3 - 30%), transparent calc(var(--draw) * 1.3))" }}>
                <Image src={`/images/plate-${r.cover[0]}.webp`} alt="" fill sizes="(min-width: 1024px) 24vw, 48vw" quality={85} className="object-contain" />
                <span className="absolute inset-0 [clip-path:inset(100%_0_0_0)] bg-paper transition-[clip-path] duration-700 ease-nib group-hover:[clip-path:inset(0)] group-focus-visible:[clip-path:inset(0)]">
                  <Image src={image(...r.cover)} alt="" fill sizes="(min-width: 1024px) 24vw, 48vw" quality={85} className="object-contain" />
                </span>
              </span>
              <span className="relative mt-4 block transition-colors delay-100 duration-500 group-hover:text-ink group-focus-visible:text-ink md:mt-6">
                <span className="block font-display text-[clamp(1.5rem,2.9vw,3.4rem)] leading-none tracking-tight">{r.name}</span>
                <span className="hand mt-3 hidden max-w-[26ch] text-[1.05rem] md:block">{r.line}</span>
                <span className="mt-3 block md:mt-5">{products.filter((p) => p.category === r.slug).length} designs</span>
              </span>
            </RoomLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
