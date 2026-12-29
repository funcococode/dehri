import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

type Jar = Parameters<typeof createServerClient>[2]["cookies"];

/** False while the site runs on sample products: accounts are then switched off. */
export const connected = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);

/** Only the server ever holds the session, so its cookies are hidden from scripts in the page. */
export const client = (jar: Jar): SupabaseClient =>
  createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: jar,
    cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production" },
  });

/** For server components, server actions and route handlers. Make a new one for every request. */
export async function supabase() {
  const jar = await cookies();
  return client({
    getAll: () => jar.getAll(),
    setAll(list) {
      try { for (const { name, value, options } of list) jar.set(name, value, options); }
      catch { /* a server component can't set cookies; src/proxy.ts has already refreshed the session */ }
    },
  });
}

/** Who is logged in, for route handlers. Null for guests. */
export async function session() {
  if (!connected()) return null;
  const db = await supabase();
  const { data } = await db.auth.getClaims();
  if (!data) return null;
  const { sub, email, user_metadata } = data.claims;
  return { db, user: { id: sub, email: email ?? "", name: String(user_metadata?.name ?? "") } };
}

/** Where to go after logging in. Anything that isn't a page on this site becomes the home page. */
export function localPath(next: unknown) {
  if (typeof next !== "string" || !next.startsWith("/")) return "/";
  const base = "http://dehri.invalid", url = URL.parse(next, base);
  if (url?.origin !== base) return "/";
  const path = url.pathname + url.search;
  return path.startsWith("//") ? "/" : path; // "/.//elsewhere.com" tidies up into another site's address
}

/** Whether Google login is switched on in Supabase (Authentication > Sign In / Providers). */
export async function googleOn() {
  if (!connected()) return false;
  try {
    const res = await fetch(`${process.env.SUPABASE_URL!.replace(/\/+$/, "")}/auth/v1/settings`, { headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY! }, next: { revalidate: 60 } });
    return res.ok && (await res.json()).external?.google === true;
  } catch { return false; }
}
/** While developing, the button shows even before Google is set up. */
export const showGoogle = async () => process.env.NODE_ENV === "development" || (await googleOn());

/** True for an hour after someone opens an emailed link, which is what lets them set a password without the old one. */
export async function cameByEmail(db: SupabaseClient) {
  const { data } = await db.auth.getClaims();
  return !!data?.claims.amr?.some((a) => typeof a !== "string" && ["otp", "recovery"].includes(a.method) && Date.now() / 1000 - a.timestamp < 3600);
}
