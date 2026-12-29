"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { usePathname } from "next/navigation";
import { image, money, rooms, type Product, type Room } from "@/lib/catalogue";
import { bag, useBag } from "@/lib/bag";
import { wishlist } from "@/lib/wishlist";
import { useCatalogue } from "./Catalogue";
import { RoomLink } from "./PageTransition";
import { useDialog } from "./useDialog";
import { WishlistLink } from "./Wishlist";

const ease = [0.62, 0.05, 0.12, 1] as const;

function BagButton() {
  const { count } = useBag();
  return (
    <button type="button" onClick={bag.open} className="-mr-2 flex items-center gap-1.5 p-2 leading-6" aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`}>
      Bag
      <span className={`relative block h-6 overflow-hidden tabular-nums ${count ? "text-madder" : ""}`}>
        (<AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={count} className="inline-block" initial={{ y: 22 }} animate={{ y: 0 }} exit={{ y: -22 }} transition={{ duration: 0.35 }}>{count}</motion.span>
        </AnimatePresence>)
      </span>
    </button>
  );
}
/** Log in, or the account once the server has said who this is. */
function AccountLink({ className }: { className?: string }) {
  const { user } = useBag();
  return <RoomLink href={user ? "/account" : "/account/login"} label={user ? "Your account" : "Log in"} className={className}>{user ? "Account" : "Log in"}</RoomLink>;
}
const bar = "gutter grid h-16 grid-cols-[1fr_auto_1fr] items-center md:h-20";
const logo = "font-display text-[2rem] leading-none tracking-tight md:text-[2.5rem]";

export function Header() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  useEffect(() => { setMenu(false); setHidden(false); }, [pathname]);
  useEffect(() => wishlist.start(), []);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setSolid(y > 80);
    if (Math.abs(y - prev) > 4) setHidden(y > prev && y > 120);
  });
  return (
    <>
      <motion.header animate={{ y: hidden ? "-102%" : "0%" }} transition={{ duration: 0.55, ease }} onFocusCapture={() => setHidden(false)} className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-500 ${solid ? "border-ink/25 bg-paper" : "border-transparent"}`}>
        <div className={bar}>
          <button type="button" onClick={() => setMenu(true)} aria-expanded={menu} aria-haspopup="dialog" className="-ml-2 flex items-center gap-3 justify-self-start p-2">
            <span aria-hidden className="grid w-6 gap-[5px]"><i className="h-px bg-current" /><i className="h-px bg-current" /><i className="h-px bg-current" /></span>Menu
          </button>
          <RoomLink href="/" aria-label="Dehri, home" className={logo}>Dehri</RoomLink>
          <div className="flex items-center gap-8 justify-self-end">
            <RoomLink href="/shop" label="Every design" className="thread hidden md:block">Shop all</RoomLink>
            <AccountLink className="thread hidden md:block" />
            <div className="flex items-center gap-1 md:gap-4"><WishlistLink /><BagButton /></div>
          </div>
        </div>
      </motion.header>
      <AnimatePresence>{menu && <Drawer close={() => setMenu(false)} pathname={pathname} />}</AnimatePresence>
    </>
  );
}

/** Three sheets drop from the top, one over the other: solid ink, ruled paper, then the page with the menu on it. */
function Drawer({ close, pathname }: { close: () => void; pathname: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const products = useCatalogue();
  const designs = (r: Room) => products.filter((p) => p.category === r.slug);
  const [room, setRoom] = useState<Room>(rooms.find((r) => pathname.endsWith(r.slug)) ?? rooms[0]);
  const [look, setLook] = useState<Product | null>(null);
  const [sub, setSub] = useState(false); // second layer, on small screens
  const back = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  useDialog(true, () => (sub ? setSub(false) : close()), panel);
  useEffect(() => { if (sub) back.current?.focus({ preventScroll: true }); else opener.current?.focus({ preventScroll: true }); }, [sub]);
  const [shown, colour] = look ? [look.slug, look.colours[0].id] : room.cover;
  const sheet = (i: number) => ({ initial: { y: "-104%" }, animate: { y: 0 }, exit: { y: "-104%" }, transition: { duration: 0.75, ease, delay: i * 0.09 } });
  const leave = (i: number) => ({ ...sheet(i), exit: { y: "-104%", transition: { duration: 0.55, ease, delay: (2 - i) * 0.06 } } });
  const size = "h-[calc(100svh-2.5rem)] lg:h-[min(46rem,calc(100svh-5rem))]";

  return (
    <div ref={panel} role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} className="fixed inset-0 z-50 outline-none" onClick={(e) => { const a = (e.target as Element).closest("a"); if (a && new URL(a.href).pathname === location.pathname) close(); }}>
      <motion.div className="absolute inset-0 bg-ink/50" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} />
      <motion.div {...leave(0)} aria-hidden className={`absolute inset-x-0 top-0 translate-y-0 bg-ink ${size}`}><div className="absolute inset-x-0 top-full -mt-px h-6 bg-ink" /></motion.div>
      <motion.div {...leave(1)} aria-hidden className={`absolute inset-x-0 top-0 ${size}`}><div className="absolute inset-x-0 top-0 -bottom-3 border-b border-ink bg-paper" style={{ backgroundImage: "repeating-linear-gradient(-58deg, var(--color-ink) 0 1.2px, transparent 1.6px 5px)" }} /></motion.div>
      <motion.div {...leave(2)} className={`absolute inset-x-0 top-0 flex flex-col overflow-hidden border-b border-ink bg-paper ${size}`}>
        <div className={`${bar} shrink-0 border-b border-ink/25`}>
          <button type="button" onClick={close} className="-ml-2 flex items-center gap-3 justify-self-start p-2">
            <span aria-hidden className="relative block size-6"><i className="absolute top-1/2 h-px w-6 rotate-45 bg-current" /><i className="absolute top-1/2 h-px w-6 -rotate-45 bg-current" /></span>Close
          </button>
          <RoomLink href="/" aria-label="Dehri, home" className={logo}>Dehri</RoomLink>
          <RoomLink href="/bag" label="Your bag" className="-mr-2 justify-self-end p-2">Your bag</RoomLink>
        </div>

        {/* large screens: category, its designs, and a plate of the one you point at */}
        <div className="gutter hidden min-h-0 flex-1 grid-cols-[1.25fr_1fr_auto] gap-12 lg:grid xl:gap-20">
          <ul className="self-center">
            {rooms.map((r, i) => (
              <motion.li key={r.slug} initial={{ opacity: 0, y: -22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.42 + i * 0.06 }}>
                <RoomLink href={`/shop/${r.slug}`} label={r.name} onPointerEnter={() => { setRoom(r); setLook(null); }} onFocus={() => { setRoom(r); setLook(null); }} className={`block py-[min(0.6rem,1.1svh)] font-display text-[clamp(2.75rem,min(5vw,9.5svh),5.25rem)] leading-none tracking-tight whitespace-nowrap transition-opacity duration-300 ${r === room ? "" : "opacity-35"}`}>{r.name}</RoomLink>
              </motion.li>
            ))}
          </ul>
          <div className="relative self-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.ul key={room.slug} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
                {designs(room).map((p) => (
                  <li key={p.slug} className="border-t border-ink/25 last:border-b">
                    <RoomLink href={`/product/${p.slug}`} label={p.name} onPointerEnter={() => setLook(p)} onFocus={() => setLook(p)} className="group flex items-baseline justify-between gap-6 py-3.5">
                      <span className="font-display text-[1.75rem] leading-tight transition-transform duration-500 ease-nib group-hover:translate-x-3">{p.name}</span><span className="tabular-nums">{money(p.price)}</span>
                    </RoomLink>
                  </li>
                ))}
                <li className="pt-5"><RoomLink href={`/shop/${room.slug}`} label={room.name} className="thread">All {room.name.toLowerCase()}</RoomLink></li>
              </motion.ul>
            </AnimatePresence>
          </div>
          <div className="relative my-8 aspect-[4/5] border border-ink/25 xl:my-10">
            <AnimatePresence initial={false}>
              <motion.div key={shown + colour} className="absolute inset-0 bg-paper" initial={{ clipPath: "inset(0% 0% 100% 0%)" }} animate={{ clipPath: "inset(0% 0% 0% 0%)" }} exit={{ opacity: 0.99 }} transition={{ duration: 0.6, ease }}>
                <Image src={image(shown, colour)} alt="" fill sizes="32rem" className="object-cover" />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="gutter hidden shrink-0 items-center gap-10 border-t border-ink/25 py-4 lg:flex">
          <RoomLink href="/shop" label="Every design" className="thread">Shop all {products.length} designs</RoomLink>
          <RoomLink href="/" className="thread">Home</RoomLink>
          <RoomLink href="/wishlist" label="Your wishlist" className="thread">Wishlist</RoomLink>
          <AccountLink className="thread" />
        </div>

        {/* small screens: categories first, then a second sheet drops over them */}
        <div className="gutter flex min-h-0 flex-1 flex-col overflow-y-auto pb-5 lg:hidden" inert={sub}>
          <ul className="my-auto py-4">
            {rooms.map((r, i) => (
              <motion.li key={r.slug} className="border-b border-ink/25" initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease, delay: 0.4 + i * 0.06 }}>
                <button type="button" aria-expanded={sub && r === room} onClick={(e) => { opener.current = e.currentTarget; setRoom(r); setLook(null); setSub(true); }} className="flex w-full items-baseline justify-between py-[min(1.1rem,2.2svh)] text-left font-display text-[clamp(2.1rem,10vw,4.5rem)] leading-none tracking-tight">{r.name}<span aria-hidden className="text-[0.6em]">+</span></button>
              </motion.li>
            ))}
          </ul>
          <div className="flex justify-between"><RoomLink href="/shop" label="Every design" className="thread">Shop all</RoomLink><RoomLink href="/" className="thread">Home</RoomLink><RoomLink href="/wishlist" label="Your wishlist" className="thread">Wishlist</RoomLink><AccountLink className="thread" /></div>
        </div>
        <AnimatePresence>
          {sub && (
            <motion.div key="sub" className="absolute inset-0 z-10 flex flex-col overflow-y-auto bg-ink text-paper lg:hidden" initial={{ y: "-101%" }} animate={{ y: 0 }} exit={{ y: "-101%" }} transition={{ duration: 0.6, ease }}>
              <div className={`${bar} shrink-0 border-b border-paper/30`}>
                <button ref={back} type="button" onClick={() => setSub(false)} className="-ml-2 justify-self-start p-2">Back</button><span aria-hidden className={logo}>Dehri</span>
                <button type="button" onClick={close} className="-mr-2 justify-self-end p-2">Close</button>
              </div>
              <div className="gutter flex flex-1 flex-col pt-6 pb-6">
                <h2 className="text-[clamp(2.1rem,10vw,4.5rem)]">{room.name}</h2>
                <ul className="mt-5">
                  {designs(room).map((p) => (
                    <li key={p.slug} className="border-t border-paper/30 last:border-b"><RoomLink href={`/product/${p.slug}`} label={p.name} className="flex items-baseline justify-between py-3.5"><span className="font-display text-2xl leading-tight">{p.name}</span><span className="tabular-nums">{money(p.price)}</span></RoomLink></li>
                  ))}
                </ul>
                <div className="relative my-4 min-h-32 flex-1"><Image src={`/images/plate-${room.cover[0]}.webp`} alt="" fill sizes="90vw" className="object-contain" /></div>
                <RoomLink href={`/shop/${room.slug}`} label={room.name} className="block bg-paper py-3.5 text-center text-ink">See all {room.name.toLowerCase()}</RoomLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
