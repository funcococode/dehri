import type { Metadata } from "next";
import { AccountForm } from "@/components/Account";
import { localPath, showGoogle } from "@/lib/supabase";

export const metadata: Metadata = { title: "Log in" };
const notices: Record<string, string> = {
  expired: "That link has expired or was already used. Log in, and if your email still needs confirming we’ll send a new one.",
  google: "Logging in with Google didn’t finish. Please try again, or use your email.",
  confirmed: "Your link was opened in a different browser from the one you signed up in. Your email should be confirmed now, so please log in.",
};
export default async function Page({ searchParams }: PageProps<"/account/login">) {
  const { next, notice } = await searchParams;
  return <AccountForm kind="login" google={await showGoogle()} next={next ? localPath(next) : undefined} notice={notices[String(notice)]} />;
}
