import { rooms, type Room } from "@/lib/catalogue";
import { getProducts } from "@/lib/products";
import { RoomLink } from "./PageTransition";
import { RoomTitle } from "./RoomTitle";
import { Suspense } from "react";
import { ShopGrid, ShopGridFromUrl } from "./ShopGrid";

export async function ShopPage({ room }: { room?: Room }) {
  const products = await getProducts();
  const items = room ? products.filter((p) => p.category === room.slug) : products;
  const tab = "block py-2 whitespace-nowrap";
  return (
    <div className="gutter pt-28 pb-28 md:pt-40 md:pb-40">
      <div className="mb-10 grid items-end gap-6 md:mb-16 lg:grid-cols-[1fr_24rem]">
        <RoomTitle className="text-[clamp(3.1rem,9vw,9rem)]">{room?.name ?? "Every design"}</RoomTitle>
        <p className="hand max-w-[34ch] text-[1.15rem] md:text-[1.3rem] lg:pb-3">{room?.line ?? "Every design, in three colours each. Pick a colour below to see everything that goes with it."}</p>
      </div>
      <nav aria-label="Rooms" className="no-bar -mx-[clamp(1.125rem,4vw,4rem)] mb-5 overflow-x-auto px-[clamp(1.125rem,4vw,4rem)]">
        <ul className="flex gap-7 border-b border-ink/25">
          {[undefined, ...rooms].map((r) => {
            const on = r?.slug === room?.slug;
            return <li key={r?.slug ?? "all"} className={on ? "-mb-px border-b-2 border-madder" : ""}><RoomLink href={r ? `/shop/${r.slug}` : "/shop"} label={r?.name ?? "Every design"} aria-current={on ? "page" : undefined} className={tab}>{r?.name ?? "All"}</RoomLink></li>;
          })}
        </ul>
      </nav>
      <Suspense fallback={<ShopGrid items={items} />}><ShopGridFromUrl items={items} /></Suspense>
    </div>
  );
}
