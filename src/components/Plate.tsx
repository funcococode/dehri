"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { image, ink, type Colour, type Product } from "@/lib/catalogue";
import { gsap } from "@/lib/gsap";

/** The real cloth, large. The pointer carries a magnifying glass; the button wipes to the pen drawing. */
export function Plate({ product: p, colour: c, detail, alt, eager }: { product: Product; colour: Colour; detail?: boolean; alt: string; eager?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [near, setNear] = useState(false);
  const at = (e: React.PointerEvent) => { const r = root.current!.getBoundingClientRect(); return { "--x": `${e.clientX - r.left}px`, "--y": `${e.clientY - r.top}px` }; };
  const sizes = "(min-width: 1024px) 56vw, 92vw";
  return (
    <div className="relative">
      <div ref={root} className="relative aspect-[4/5] overflow-hidden [--r:0px] [--x:50%] [--y:50%]"
        onPointerEnter={(e) => { if (e.pointerType !== "mouse") return; setNear(true); if (!full) { gsap.killTweensOf(root.current); gsap.set(root.current, at(e)); gsap.to(root.current, { "--r": "105px", duration: 0.45, ease: "power3.out" }); } }}
        onPointerMove={(e) => { if (e.pointerType === "mouse" && !full) gsap.set(root.current, at(e)); }}
        onPointerLeave={() => { if (!full) gsap.to(root.current, { "--r": "0px", duration: 0.35, ease: "power2.in" }); }}>
        <AnimatePresence initial={false}>
          <motion.div key={c.id} className="absolute inset-0 bg-paper" initial={{ clipPath: "inset(0% 100% 0% 0%)" }} animate={{ clipPath: "inset(0% 0% 0% 0%)" }} exit={{ opacity: 0.99 }} transition={{ duration: 0.9, ease: [0.62, 0.05, 0.12, 1], delay: detail ? 0.08 : 0 }}>
            <Image src={image(p.slug, c.id, detail)} alt={alt} fill sizes={sizes} quality={85} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className="object-cover" />
          </motion.div>
        </AnimatePresence>
        {near && (
          <>
            <div className="pointer-events-none absolute inset-0" style={{ clipPath: "circle(var(--r) at var(--x) var(--y))" }}>
              <div className="absolute inset-0 scale-[2.2]" style={{ transformOrigin: "var(--x) var(--y)" }}><Image key={c.id} src={image(p.slug, c.id, detail)} alt="" fill sizes="1440px" quality={85} className="object-cover" /></div>
            </div>
            <span aria-hidden className="pointer-events-none absolute rounded-full border-2 border-ink" style={{ left: "var(--x)", top: "var(--y)", width: "calc(var(--r) * 2)", height: "calc(var(--r) * 2)", transform: "translate(-50%, -50%)" }} />
          </>
        )}
        <AnimatePresence>
          {full && (
            <motion.div className="absolute inset-0 bg-paper" initial={{ clipPath: "inset(0% 0% 100% 0%)" }} animate={{ clipPath: "inset(0% 0% 0% 0%)" }} exit={{ clipPath: "inset(0% 0% 100% 0%)" }} transition={{ duration: 0.9, ease: [0.62, 0.05, 0.12, 1] }}>
              <Image src={ink(p.slug, c.id, detail ? "detail" : "large")} alt="" fill sizes={sizes} quality={85} className="object-cover" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <button type="button" aria-pressed={full} data-on={full} className="hatch absolute right-3 bottom-3 bg-paper px-5 py-2.5 md:right-6 md:bottom-6"
        onClick={() => { setFull(!full); gsap.set(root.current, { "--r": "0px" }); }}>
        {full ? "Show the cloth" : "Show the drawing"}
      </button>
    </div>
  );
}
