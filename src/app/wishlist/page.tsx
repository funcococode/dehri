import type { Metadata } from "next";
import { RoomTitle } from "@/components/RoomTitle";
import { WishlistPage } from "@/components/Wishlist";

export const metadata: Metadata = { title: "Your wishlist" };
export default function Page() {
  return (
    <div className="gutter min-h-[80svh] bg-paper pt-28 md:pt-40">
      <RoomTitle className="mb-10 text-[clamp(3.1rem,8vw,8rem)] md:mb-16">Your wishlist</RoomTitle>
      <WishlistPage />
    </div>
  );
}
