import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { connected, localPath, supabase } from "@/lib/supabase";

const types = ["signup", "email", "recovery"];

/**
 * Where the links in our emails land, and where Google sends people back to (`via=google`). With the templates in supabase/templates they carry a `token_hash` and work on
 * any device; Supabase's own templates send a `code`, which only works in the browser that asked for the email.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams, type = q.get("type") ?? "", token_hash = q.get("token_hash"), code = q.get("code");
  const next = type === "recovery" ? "/account/new-password" : localPath(q.get("next"));
  let ok = false;
  if (connected() && (token_hash || code)) {
    const { auth } = await supabase();
    const { error } = token_hash && types.includes(type)
      ? await auth.verifyOtp({ token_hash, type: type as EmailOtpType })
      : code ? await auth.exchangeCodeForSession(code) : { error: new Error("No code") };
    ok = !error;
  }
  const to = ok ? next : q.get("via") === "google" ? "/account/login?notice=google" : next === "/account/new-password" ? "/account/forgot?notice=expired" : `/account/login?notice=${code ? "confirmed" : "expired"}`;
  const response = NextResponse.redirect(new URL(to, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
