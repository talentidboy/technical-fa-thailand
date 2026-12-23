import { can } from "@/lib/auth/permissions";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { EXPIRING_DAYS } from "@/lib/academy";
import { ManageNav } from "@/components/academy/ManageNav";

export const metadata: Metadata = { title: "จัดการ Academy Licensing | FA Thailand" };

// ชิ้นส่วนของพอร์ทัลอคาเดมี (ManageUi) ใช้สีฟ้าของตัวเอง — ในหน้าจัดการเปลี่ยนเป็นสีกลางของระบบจัดการทุกหมวด
const ADMIN_COLOURS = {
  "--ac-blue": "var(--color-adm-blue)",
  "--ac-blue-dark": "var(--color-adm-blue-dark)",
  "--ac-ink": "var(--color-adm-ink)",
  "--ac-ink-2": "var(--color-adm-soft)",
  "--ac-tint": "var(--color-adm-tint)",
  "--ac-bg": "var(--color-adm-bg)",
} as React.CSSProperties;

// โครงหน้าจัดการ: เมนูซ้าย + เนื้อหา (การ์ด/หัวเรื่องแบบเดียวกับพอร์ทัลอคาเดมี) · เฉพาะแอดมิน/เจ้าหน้าที่
export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || (!can(user, "academy"))) redirect("/academies");
  const now = new Date();
  const soon = new Date(now.getTime() + EXPIRING_DAYS * 86_400_000);
  const [applications, accounts, expiring] = await Promise.all([
    prisma.academyApplication.count({ where: { status: "SUBMITTED" } }),
    prisma.academyMember.count({ where: { status: "PENDING" } }),
    prisma.academyLicence.count({ where: { status: "ACTIVE", expiresAt: { gte: now, lte: soon }, academy: { active: true } } }),
  ]);
  return (
    <div style={ADMIN_COLOURS} className="min-h-screen bg-adm-bg text-adm-ink lg:flex">
      <ManageNav counts={{ applications, accounts, expiring }} email={user.email} isAdmin={user.role === "ADMIN"} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
