import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductFromUrl, ProductView } from "@/components/ProductView";
import { productOf, roomOf } from "@/lib/catalogue";
import { getProducts } from "@/lib/products";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await getProducts()).map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productOf(await getProducts(), (await params).slug);
  return p ? { title: `${p.name} ${roomOf(p.category)!.one.toLowerCase()}`, description: p.blurb } : {};
}
export default async function Page({ params }: Props) {
  const p = productOf(await getProducts(), (await params).slug);
  if (!p) notFound();
  return <Suspense fallback={<ProductView product={p} />}><ProductFromUrl product={p} /></Suspense>;
}
