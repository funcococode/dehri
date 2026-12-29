"use client";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useBag } from "@/lib/bag";
import { families, familyHex, rooms } from "@/lib/catalogue";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useCatalogue } from "./Catalogue";
import { RoomLink } from "./PageTransition";

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const products = useCatalogue();
  const { user } = useBag();
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const q = gsap.utils.selector(root), [street] = q("[data-street]");
      // the street is cut outward from the middle while the name rises behind the roofline
      gsap.fromTo(street, { "--draw": "0%" }, { "--draw": "100%", duration: 2.6, ease: "power2.inOut", scrollTrigger: { trigger: street, start: "top 85%" } });
      gsap.fromTo(q("[data-name]"), { yPercent: 62 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: street, start: "top bottom", end: "bottom bottom", scrub: 0.5 } });
      gsap.from(q("[data-rule]"), { scaleX: 0, duration: 1.4, stagger: 0.08, ease: "power3.inOut", scrollTrigger: { trigger: root.current, start: "top 75%" } });
    });
  }, { scope: root, dependencies: [pathname], revertOnUpdate: true });

  const item = "inline-block py-1 transition-transform duration-500 ease-nib hover:translate-x-2";
  return (
    <footer ref={root} className="relative overflow-hidden bg-ink text-paper">
      <div className="gutter pt-20 md:pt-32">
        <div className="flex flex-wrap items-end justify-between gap-8 pb-12 md:pb-20">
          <p className="max-w-[24ch] font-display text-[clamp(2.4rem,5.4vw,5.75rem)] leading-[1.02] tracking-tight">A home starts at the doorstep. <span className="hand text-[0.74em] whitespace-nowrap text-madder-lit">The rest is cloth.</span></p>
          <RoomLink href="/shop" label="Every design" className="inline-block border border-madder-lit px-8 py-3.5 transition-colors duration-300 hover:border-madder hover:bg-madder">Shop all {products.length} designs</RoomLink>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-6 lg:gap-x-10">
          {rooms.map((r) => (
            <div key={r.slug}>
              <span data-rule className="block h-px origin-left bg-madder-lit" />
              <h2 className="pt-4 text-2xl whitespace-nowrap"><RoomLink href={`/shop/${r.slug}`} label={r.name}>{r.name}</RoomLink></h2>
              <ul className="mt-3">{products.filter((p) => p.category === r.slug).map((p) => <li key={p.slug}><RoomLink href={`/product/${p.slug}`} label={p.name} className={item}>{p.name}</RoomLink></li>)}</ul>
            </div>
          ))}
          <div>
            <span data-rule className="block h-px origin-left bg-madder-lit" />
            <h2 className="pt-4 text-2xl">By colour</h2>
            <ul className="mt-3">{families.map((f) => <li key={f}><RoomLink href={`/shop?family=${f}`} label={f} className={item}><span aria-hidden className="mr-2.5 inline-block size-3 border border-paper/60" style={{ background: familyHex[f] }} />{f}</RoomLink></li>)}</ul>
          </div>
          <div>
            <span data-rule className="block h-px origin-left bg-madder-lit" />
            <h2 className="pt-4 text-2xl">Dehri</h2>
            <ul className="mt-3">
              <li><RoomLink href="/" className={item}>Home</RoomLink></li>
              <li><RoomLink href="/shop" label="Every design" className={item}>Shop all</RoomLink></li>
              <li><RoomLink href="/bag" label="Your bag" className={item}>Your bag</RoomLink></li>
              <li><RoomLink href="/wishlist" label="Your wishlist" className={item}>Your wishlist</RoomLink></li>
              <li><RoomLink href={user ? "/account" : "/account/login"} label={user ? "Your account" : "Log in"} className={item}>{user ? "Your account" : "Log in"}</RoomLink></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="relative mt-10 pt-[clamp(6.5rem,17vw,20rem)] md:mt-4">
        <p data-name aria-hidden className="engraved absolute inset-x-0 top-0 text-center font-display text-[clamp(9rem,31vw,38rem)] leading-[0.95] tracking-[-0.04em] select-none [--line:var(--color-paper)]">Dehri</p>
        <div data-street className="relative left-1/2 aspect-[3600/1100] w-[max(100%,68rem)] -translate-x-1/2" style={{ maskImage: "linear-gradient(90deg, transparent calc(50% - var(--draw) * .6), #000 calc(56% - var(--draw) * .6), #000 calc(44% + var(--draw) * .6), transparent calc(50% + var(--draw) * .6))" }}>
          <Image src="/images/plate-haveli.webp" alt="Engraving of a long haveli front at night, with curtained arches, a lattice parapet and three domed pavilions on the roof." fill sizes="(min-width: 1088px) 100vw, 1088px" quality={85} className="object-fill" />
        </div>
      </div>
    </footer>
  );
}
