import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForgotPasswordFlow } from "@/components/auth/ForgotPasswordFlow";
import { resetProgress } from "@/lib/auth/password-reset";
import { PUBLIC_AUDIENCES } from "../audiences";

export const metadata: Metadata = { title: "ลืมรหัสผ่าน", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({ params }: { params: Promise<{ who: string }> }) {
  const { who } = await params;
  if (!Object.hasOwn(PUBLIC_AUDIENCES, who)) notFound();
  const key = who as keyof typeof PUBLIC_AUDIENCES;
  const { title, login, username } = PUBLIC_AUDIENCES[key];
  return <ForgotPasswordFlow who={key} title={title} loginHref={login} username={username} initial={await resetProgress(key)} />;
}
