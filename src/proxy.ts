import { NextResponse, type NextRequest } from "next/server";
import { client, connected } from "@/lib/supabase";

/** Keeps the session fresh for the account pages, which can read cookies but not set them. The shop pages stay cached. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!connected() || !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  await client({
    getAll: () => request.cookies.getAll(),
    setAll(list, headers) {
      for (const { name, value } of list) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of list) response.cookies.set(name, value, options);
      for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
    },
  }).auth.getClaims();
  return response;
}

export const config = { matcher: "/account/:path*" };
