"use client";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { families, familyHex, type Product } from "@/lib/catalogue";
import { ProductCard } from "./ProductCard";

type Sort = "featured" | "low" | "high";

/** `/shop?family=Blue` opens with that colour already picked. */
export function ShopGridFromUrl({ items }: { items: Product[] }) {
  const family = useSearchParams().get("family");
  return <ShopGrid key={family} items={items} start={families.find((f) => f === family)} />;
}

export function ShopGrid({ items, start }: { items: Product[]; start?: string }) {
  const [family, setFamily] = useState<string | null>(start ?? null);
  const [sort, setSort] = useState<Sort>("featured");
  const available = families.filter((f) => items.some((p) => p.colours.some((c) => c.family === f)));
  const shown = useMemo(() => {
    const list = items.filter((p) => !family || p.colours.some((c) => c.family === family));
    return sort === "featured" ? list : [...list].sort((a, b) => (sort === "low" ? a.price - b.price : b.price - a.price));
  }, [items, family, sort]);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 md:mb-12">
        <div role="group" aria-label="Filter by colour" className="no-bar -mx-[clamp(1.125rem,4vw,4rem)] flex max-w-[100vw] gap-2 overflow-x-auto px-[clamp(1.125rem,4vw,4rem)] py-1">
          {available.map((f) => {
            const on = f === family;
            return (
              <button key={f} type="button" aria-pressed={on} onClick={() => setFamily(on ? null : f)} className="hatch flex h-11 shrink-0 items-center gap-2.5 pr-4 pl-3">
                <span className="size-4 border border-current" style={{ background: familyHex[f] }} />{f}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2">Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 border border-ink/40 bg-paper px-3">
            <option value="featured">Featured</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option>
          </select>
        </label>
      </div>
      <p className="sr-only" role="status">{shown.length} designs shown</p>
      <motion.ul layout className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-6 md:gap-y-16 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {shown.map((p, i) => (
            <motion.li key={p.slug} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.55, ease: [0.62, 0.05, 0.12, 1], delay: Math.min(i, 7) * 0.03 }}>
              <ProductCard key={family ?? "all"} product={p} initial={family ? p.colours.find((c) => c.family === family)?.id : undefined} sizes="(min-width: 1024px) 23vw, 48vw" eager={i < 4} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </>
  );
}
