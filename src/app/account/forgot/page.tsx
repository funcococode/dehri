import type { Metadata } from "next";
import { AccountForm } from "@/components/Account";

export const metadata: Metadata = { title: "Forgot your password" };
export default async function Page({ searchParams }: PageProps<"/account/forgot">) {
  const { notice } = await searchParams;
  return <AccountForm kind="forgot" notice={notice === "expired" ? "That link has expired, was already used, or was opened in a different browser. Ask for a new one below." : undefined} />;
}
