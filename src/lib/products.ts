import type { Product } from "./catalogue";

type Placed<T> = T & { position: number };
type Row = Omit<Product, "sizes" | "colours"> & { sizes: Placed<Product["sizes"][number]>[]; colours: Placed<Product["colours"][number]>[] };

const SELECT = "slug,name,category,price,fabric,blurb,care,includes,sizes:product_sizes(label,add:price_add,position),colours:product_colours(id,name,family,base,accent,third,wall,position)";
const inOrder = <T,>(rows: Placed<T>[]) => rows.sort((a, b) => a.position - b.position).map(({ position, ...rest }) => rest as unknown as T);

/** Every product on sale, from Supabase. Server only: client components read them with `useCatalogue`. */
export async function getProducts(): Promise<Product[]> {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) {
    console.warn("Supabase is not connected (see .env.example). Showing the sample products in src/data/products.json.");
    return (await import("@/data/products.json")).default as unknown as Product[];
  }
  if (!url || !key) throw new Error("Set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, or neither.");
  // An edit in Supabase shows on the site within about a minute. If a refresh fails, Next keeps serving the last good page.
  const res = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/products?select=${SELECT}&order=position,slug`, { headers: { apikey: key }, next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`Supabase returned ${res.status} for the products: ${await res.text()}`);
  const rows: Row[] = await res.json();
  // A product still being entered has no size or colour to sell yet.
  return rows.filter((r) => r.sizes.length && r.colours.length).map((r) => ({ ...r, sizes: inOrder(r.sizes), colours: inOrder(r.colours) }));
}
