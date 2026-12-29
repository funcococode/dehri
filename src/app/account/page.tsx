import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountHome } from "@/components/Account";
import { connected, supabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "Your account" };
export default async function Page({ searchParams }: PageProps<"/account">) {
  const { notice } = await searchParams;
  const user = connected() ? (await (await supabase()).auth.getUser()).data.user : null;
  if (!user) redirect("/account/login");
  return <AccountHome name={String(user.user_metadata.name ?? "")} email={user.email ?? ""} notice={notice === "password" ? "Your new password is saved, and any other devices have been logged out." : undefined} />;
}
