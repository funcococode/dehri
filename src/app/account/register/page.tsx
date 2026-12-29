import type { Metadata } from "next";
import { AccountForm } from "@/components/Account";
import { localPath, showGoogle } from "@/lib/supabase";

export const metadata: Metadata = { title: "Make an account" };
export default async function Page({ searchParams }: PageProps<"/account/register">) {
  const { next } = await searchParams;
  return <AccountForm kind="register" google={await showGoogle()} next={next ? localPath(next) : undefined} />;
}
