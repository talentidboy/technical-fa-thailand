import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { areasFor } from "@/components/admin/areas";
import { BrandLogo } from "@/components/BrandLogo";
import { btn } from "@/components/admin/ui";
import { House, LogOut, Settings, TriangleAlert } from "lucide-react";

export const metadata: Metadata = { title: "ระบบจัดการ | FA Thailand Technical" };

// หน้าแรกของแอดมิน/เจ้าหน้าที่หลังเข้าสู่ระบบ: เมนูใหญ่เลือกระบบจัดการที่จะเข้า
// เข้าแล้วแต่ละหมวดไม่มีปุ่มสลับไปหมวดอื่น — จะไปหมวดอื่นต้องกลับมาที่หน้านี้ (ลิงก์ "ระบบจัดการทั้งหมด" บนสุดของแถบซ้าย)
export default async function AdminHubPage() {
  const user = await requireStaff();
  const isAdmin = user.role === "ADMIN";
  const zero = Promise.resolve(0);

  // งานที่รอดำเนินการของแต่ละหมวด — แสดงเป็นตัวเลขบนเมนู
  const [editRequests, renewals, applicants, errors, academyApps, academyMembers] = await Promise.all([
    isAdmin ? prisma.profileEditRequest.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.licenseRenewal.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.application.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.errorLog.count({ where: { resolved: false } }).catch(() => 0) : zero,
    prisma.academyApplication.count({ where: { status: "SUBMITTED" } }),
    prisma.academyMember.count({ where: { status: "PENDING" } }),
  ]);
  const pendingBy: Record<string, number> = {
    coach: editRequests + renewals + applicants,
    academy: academyApps + academyMembers,
  };
  const now = new Date();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <Link href="/admin" className="flex min-w-0 items-center gap-3">
            <BrandLogo tone="navy" className="h-9" priority />
            <span className="min-w-0 border-l border-slate-200 pl-3 leading-tight">
              <span className="block truncate text-sm font-semibold text-slate-900">ระบบจัดการ</span>
              <span className="block truncate text-xs text-slate-500">ฝ่ายเทคนิค · FA Thailand</span>
            </span>
          </Link>
          <nav aria-label="บัญชี" className="ml-auto flex flex-none items-center gap-1">
            <Link href="/" className={btn.ghost} title="หน้าแรกของเว็บ">
              <House className="h-4 w-4" />
              <span className="hidden sm:inline">หน้าเว็บ</span>
            </Link>
            <Link href="/settings" className={btn.ghost} title="ตั้งค่าบัญชี / เปลี่ยนรหัสผ่าน">
              <Settings className="h-4 w-4" />
              <span className="hidden max-w-48 truncate md:inline">{user.email}</span>
            </Link>
            <form action={logout}>
              <button type="submit" className={btn.ghost}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">ออกจากระบบ</span>
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-12">
        <p className="text-sm text-slate-500">
          {now.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">เลือกระบบที่ต้องการจัดการ</h1>

        {errors > 0 && (
          <Link href="/errors" className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 hover:bg-red-100">
            <TriangleAlert className="h-4 w-4 flex-none" />
            มีข้อผิดพลาดของระบบที่ยังไม่แก้ {errors.toLocaleString()} รายการ
            <span className="ml-auto font-medium underline">ดูรายการ</span>
          </Link>
        )}

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areasFor(isAdmin).map((a) => {
            const Icon = a.icon;
            const pending = pendingBy[a.key] ?? 0;
            return (
              <li key={a.key}>
                <Link
                  href={a.href}
                  className="group relative flex h-full min-h-44 flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-[border-color,box-shadow] hover:border-slate-300 hover:shadow-[0_4px_16px_-6px_rgb(15_23_42/0.15)]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl text-white" style={{ background: a.hex }}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="mt-5 text-lg font-semibold text-slate-900 group-hover:underline">{a.label}</span>
                  <span className="mt-1 text-sm text-slate-500">{a.desc}</span>
                  {pending > 0 && (
                    <span className="absolute right-5 top-5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      รอดำเนินการ {pending.toLocaleString()}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
