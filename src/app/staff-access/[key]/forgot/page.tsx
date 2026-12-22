import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForgotPasswordFlow } from "@/components/auth/ForgotPasswordFlow";
import { resetProgress } from "@/lib/auth/password-reset";
import { isStaffLoginKey } from "@/lib/auth/staff-login";

export const metadata: Metadata = { title: "ลืมรหัสผ่านเจ้าหน้าที่", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function StaffForgotPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isStaffLoginKey(key)) notFound();
  return <ForgotPasswordFlow who="staff" staffKey={key} title="บัญชีเจ้าหน้าที่ฝ่ายเทคนิค" loginHref={`/staff-access/${key}`} username initial={await resetProgress("staff")} />;
}
