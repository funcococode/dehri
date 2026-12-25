import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopPage } from "@/components/ShopPage";
import { roomOf, rooms } from "@/lib/catalogue";

type Props = { params: Promise<{ room: string }> };
export const generateStaticParams = () => rooms.map((r) => ({ room: r.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = roomOf((await params).room);
  return r ? { title: r.name, description: r.line } : {};
}
export default async function Page({ params }: Props) {
  const room = roomOf((await params).room);
  if (!room) notFound();
  return <ShopPage room={room} />;
}
