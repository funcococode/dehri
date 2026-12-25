"use client";
import { useId } from "react";
import { motion } from "framer-motion";
import type { Product } from "@/lib/catalogue";

/** Colourways as split chips: ground colour and print colour. */
export function Swatches({ product: p, value, onChange, small }: { product: Product; value: string; onChange: (id: string) => void; small?: boolean }) {
  const ring = useId();
  return (
    <div role="group" aria-label={`${p.name} colours`} className="flex">
      {p.colours.map((c) => (
        <button key={c.id} type="button" title={c.name} aria-label={c.name} aria-pressed={c.id === value} onClick={() => onChange(c.id)} className={`relative grid place-items-center ${small ? "size-10" : "size-14"}`}>
          {c.id === value && <motion.span layoutId={ring} className={`absolute border border-ink ${small ? "size-7" : "size-12"}`} transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
          <span className={`border border-ink/30 ${small ? "size-5" : "size-10"}`} style={{ background: `linear-gradient(135deg, ${c.base} 50%, ${c.accent} 50%)` }} />
        </button>
      ))}
    </div>
  );
}
