import { RoomLink } from "@/components/PageTransition";

export default function NotFound() {
  return (
    <div className="gutter grid min-h-[100svh] content-center gap-8 pt-24 pb-16">
      <h1 className="max-w-[10ch] text-[clamp(3rem,8vw,8rem)]">This door leads nowhere</h1>
      <p className="hand max-w-[34ch] text-[1.35rem]">The page has moved or never existed. The rooms are all still where they were.</p>
      <p><RoomLink href="/shop" label="Every design" className="hatch-solid inline-block px-8 py-4">Shop all</RoomLink></p>
    </div>
  );
}
