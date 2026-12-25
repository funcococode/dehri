import type { Metadata } from "next";
import { BagPage } from "@/components/Bag";
import { RoomTitle } from "@/components/RoomTitle";

export const metadata: Metadata = { title: "Your bag" };
export default function Page() {
  return (
    <div className="gutter min-h-[80svh] bg-paper pt-28 md:pt-40">
      <RoomTitle className="mb-10 text-[clamp(3.1rem,8vw,8rem)] md:mb-16">Your bag</RoomTitle>
      <BagPage />
    </div>
  );
}
