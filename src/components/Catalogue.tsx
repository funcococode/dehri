"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Product } from "@/lib/catalogue";

const Context = createContext<Product[]>([]);

export function Catalogue({ products, children }: { products: Product[]; children: ReactNode }) {
  return <Context value={products}>{children}</Context>;
}
export const useCatalogue = () => useContext(Context);
