"use server";
import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cameByEmail, connected, googleOn, localPath, supabase } from "@/lib/supabase";

/** `error` is shown in the form, `sent` replaces it with a "check your email" note, `next` is where to go now. */
export type Result = { error?: string; sent?: string; next?: string };

const OFF: Result = { error: "Accounts aren’t switched on yet. Your bag is still saved on this device." };
const field = (f: FormData, name: string) => String(f.get(name) ?? "");
const email = (f: FormData) => field(f, "email").trim().toLowerCase();
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254;

async function link(next: string, extra = "") {
  const h = await headers();
  return `${h.get("origin") ?? `https://${h.get("host")}`}/auth/confirm?next=${encodeURIComponent(next)}${extra}`;
}
function weak(password: string) {
  if (password.length < 8) return "Please use at least 8 characters for your password.";
  if (new TextEncoder().encode(password).length > 72) return "That password is too long. Please keep it under 72 characters.";
}
function explain(e: AuthError): Result {
  if (e.code === "invalid_credentials") return { error: "That email and password don’t match. Check both, or reset your password." };
  if (e.code === "weak_password") return { error: "That password is too easy to guess. Please choose a longer one." };
  if (e.code === "same_password") return { error: "That is already your password. Please choose a new one." };
  if (e.code === "user_already_exists" || e.code === "email_exists") return { error: "There is already an account with that email. Try logging in." };
  if (e.code === "over_email_send_rate_limit") return { error: "We’ve sent as many emails as we can for now. Please try again in an hour." };
  if (e.status === 429) return { error: "Too many tries. Please wait a minute and try again." };
  console.error("Account request failed:", e.status, e.code, e.message);
  if (e.code === "email_address_not_authorized") return { error: "We can’t send emails to that address yet. Please try again later." };
  return { error: "Something went wrong at our end. Please try again." };
}

export async function register(_: Result, f: FormData): Promise<Result> {
  if (!connected()) return OFF;
  const name = field(f, "name").trim().slice(0, 80), to = email(f), password = field(f, "password"), next = localPath(field(f, "next"));
  if (!name) return { error: "Please tell us your name." };
  if (!isEmail(to)) return { error: "Please check your email address." };
  const bad = weak(password);
  if (bad) return { error: bad };
  const { data, error } = await (await supabase()).auth.signUp({ email: to, password, options: { data: { name }, emailRedirectTo: await link(next) } });
  if (error) return explain(error);
  return data.session ? { next } : { sent: `We’ve sent a link to ${to}. Open it to finish making your account. If you already have one, just log in.` };
}

export async function login(_: Result, f: FormData): Promise<Result> {
  if (!connected()) return OFF;
  const to = email(f), password = field(f, "password"), next = localPath(field(f, "next"));
  if (!isEmail(to) || !password) return { error: "Please enter your email and password." };
  const { auth } = await supabase();
  const { error } = await auth.signInWithPassword({ email: to, password });
  if (!error) return { next };
  if (error.code !== "email_not_confirmed") return explain(error);
  const again = await auth.resend({ type: "signup", email: to, options: { emailRedirectTo: await link(next) } });
  return again.error ? explain(again.error) : { sent: `Your email isn’t confirmed yet, so we’ve sent a new link to ${to}. Open it to log in.` };
}

/** Sends the browser to Google, which sends it back to /auth/confirm. Makes the account if there isn't one. */
export async function google(_: Result, f: FormData): Promise<Result> {
  if (!connected()) return OFF;
  if (!(await googleOn())) return { error: "Google login isn’t switched on yet. Please use your email for now." };
  const { data, error } = await (await supabase()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await link(localPath(field(f, "next")), "&via=google"), queryParams: { prompt: "select_account" } },
  });
  if (error) return explain(error);
  redirect(data.url);
}

export async function forgot(_: Result, f: FormData): Promise<Result> {
  if (!connected()) return OFF;
  const to = email(f);
  if (!isEmail(to)) return { error: "Please check your email address." };
  const { error } = await (await supabase()).auth.resetPasswordForEmail(to, { redirectTo: await link("/account/new-password") });
  // Never says whether the address has an account.
  return error ? explain(error) : { sent: `If ${to} has an account, a link to set a new password is on its way.` };
}

export async function newPassword(_: Result, f: FormData): Promise<Result> {
  if (!connected()) return OFF;
  const password = field(f, "password"), bad = weak(password);
  if (bad) return { error: bad };
  const db = await supabase();
  if (!(await cameByEmail(db))) return { next: "/account/forgot?notice=expired" };
  const { error } = await db.auth.updateUser({ password });
  if (error) return explain(error);
  await db.auth.signOut({ scope: "others" }); // whoever knew the old password is logged out
  return { next: "/account?notice=password" };
}

export async function logout() {
  if (connected()) await (await supabase()).auth.signOut({ scope: "local" });
}
