import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { EXPIRING_DAYS } from "@/lib/academy";
import { AcademyTopBar } from "@/components/academy/AcademyShell";
import { ManageNav } from "@/components/academy/ManageNav";
import { HomeButton } from "@/components/HomeButton";
import { academyFont } from "@/components/typefaces/academy";
import { logout } from "@/app/login/actions";
import { ArrowLeft, ExternalLink, LogOut } from "lucide-react";

export const metadata: Metadata = { title: "จัดการ Academy Licensing | FA Thailand" };

// โครงหน้าจัดการ (สมาคมฯ): หน้าตาเดียวกับพอร์ทัลอคาเดมี — แถบบนสีฟ้า + เมนูปุ่มเม็ดยา + เนื้อหา · เฉพาะแอดมิน/เจ้าหน้าที่
// ไปหมวดอื่นของระบบจัดการต้องกลับหน้ารวม (/admin) ก่อน — ปุ่ม "ระบบจัดการทั้งหมด" มุมขวาบน
export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) redirect("/academies");
  const now = new Date();
  const soon = new Date(now.getTime() + EXPIRING_DAYS * 86_400_000);
  const [applications, accounts, expiring] = await Promise.all([
    prisma.academyApplication.count({ where: { status: "SUBMITTED" } }),
    prisma.academyMember.count({ where: { status: "PENDING" } }),
    prisma.academyLicence.count({ where: { status: "ACTIVE", expiresAt: { gte: now, lte: soon }, academy: { active: true } } }),
  ]);
  const ghost = "h-10 items-center gap-1.5 rounded-lg border border-[#0b1220]/25 px-3 text-sm font-semibold text-[#0b1220] hover:bg-white/20";
  return (
    <div className={`${academyFont.className} min-h-screen bg-[#f4f8fc]`}>
      <AcademyTopBar href="/academies/manage" subtitle="ระบบจัดการ (สมาคมฯ)">
        <Link href="/admin" className={`${ghost} inline-flex`} title="กลับหน้าเลือกระบบจัดการ" aria-label="ระบบจัดการทั้งหมด">
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden lg:inline">ระบบจัดการทั้งหมด</span>
        </Link>
        <Link href="/academies" className={`${ghost} hidden md:flex`}>
          <ExternalLink className="h-4 w-4" />
          ทำเนียบ
        </Link>
        <Link
          href="/settings"
          title={`${user.email} · ${user.role === "ADMIN" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} · ตั้งค่าบัญชี`}
          aria-label="บัญชีของฉัน"
          className="hidden h-10 w-10 items-center justify-center rounded-lg bg-white/25 text-sm font-bold uppercase text-[#0b1220] ring-1 ring-[#0b1220]/20 hover:bg-white/40 sm:flex"
        >
          {user.email.charAt(0)}
        </Link>
        <form action={logout}>
          <button type="submit" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0b1220] px-3 text-sm font-semibold text-white hover:bg-[#1b2230]">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">ออกจากระบบ</span>
          </button>
        </form>
        <HomeButton />
      </AcademyTopBar>
      <ManageNav counts={{ applications, accounts, expiring }} />
      {children}
    </div>
  );
}
