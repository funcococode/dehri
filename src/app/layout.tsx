import type { Metadata, Viewport } from "next";
import { Fraunces, Hanken_Grotesk, Homemade_Apple } from "next/font/google";
import type { ReactNode } from "react";
import { BagDrawer } from "@/components/Bag";
import { Catalogue } from "@/components/Catalogue";
import { PageTransition } from "@/components/PageTransition";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Motion } from "@/components/Motion";
import { getProducts } from "@/lib/products";
import "./globals.css";

const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-text" });
const hand = Homemade_Apple({ weight: "400", subsets: ["latin"], variable: "--font-pen" });
const display = Fraunces({ axes: ["opsz"], subsets: ["latin"], variable: "--font-title" });

export const metadata: Metadata = {
  title: { default: "Dehri | Cushion covers, throws, bedsheets and curtains", template: "%s | Dehri" },
  description: "Cushion covers, sofa throws, bedsheets and curtains in colours worth coming home to.",
};
export const viewport: Viewport = { themeColor: "#f6f6f3" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const products = await getProducts();
  return (
    <html lang="en" className={`${text.variable} ${display.variable} ${hand.variable}`}>
      <body>
        <a href="#main" className="fixed top-2 left-2 z-[90] -translate-y-20 bg-ink px-5 py-3 text-paper focus:translate-y-0">Skip to content</a>
        <Catalogue products={products}>
          <Motion>
            <PageTransition>
              <Header />
              <main id="main">{children}</main>
              <Footer />
              <BagDrawer />
            </PageTransition>
          </Motion>
        </Catalogue>
      </body>
    </html>
  );
}
