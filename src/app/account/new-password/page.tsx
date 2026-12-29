import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/Account";
import { cameByEmail, connected, supabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "Set a new password" };
export default async function Page() {
  if (!connected() || !(await cameByEmail(await supabase()))) redirect("/account/forgot");
  return <AccountForm kind="password" />;
}
