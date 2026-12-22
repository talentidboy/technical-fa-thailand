import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getCurrentUser } from "@/lib/auth";
import { LOCKED_MESSAGE } from "@/lib/auth/login-guard";
import { isStaffLoginKey, isStaffRole } from "@/lib/auth/staff-login";
import { staffLogin } from "./actions";

// ไม่ให้เครื่องมือค้นหาเก็บ + ไม่ส่งที่อยู่หน้านี้ (ซึ่งมี key) ไปกับลิงก์/ภาพที่โหลดจากหน้านี้
export const metadata: Metadata = {
  title: "เข้าสู่ระบบเจ้าหน้าที่ | FA Thailand Technical",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// หน้าเข้าสู่ระบบเฉพาะแอดมิน/เจ้าหน้าที่ — key ผิด = 404 เหมือนหน้าที่ไม่มีอยู่จริง (ดู lib/auth/staff-login.ts)
export default async function StaffLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ error?: "1" | "disabled" | "locked" }>;
}) {
  const { key } = await params;
  if (!isStaffLoginKey(key)) notFound();

  const current = await getCurrentUser();
  if (current) redirect(isStaffRole(current.role) ? "/admin" : "/me");

  const { error } = await searchParams;

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#04223a] px-4">
      <div className="absolute inset-x-0 top-0 h-1 bg-amber-400" />
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="h-1.5 bg-linear-to-r from-amber-500 via-amber-300 to-amber-500" />
        <div className="p-8">
          <Link href="/technical" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700">
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าแรก
          </Link>

          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            <BrandLogo tone="navy" className="h-12" />
            <h1 className="mt-2 text-lg font-bold text-slate-900">ระบบจัดการ ฝ่ายเทคนิค</h1>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-amber-600">
              <ShieldCheck className="h-3.5 w-3.5" />
              เข้าสู่ระบบเจ้าหน้าที่
            </p>
            <p className="text-sm text-slate-500">เฉพาะบัญชีผู้ดูแลระบบและเจ้าหน้าที่</p>
          </div>

          <form action={staffLogin} className="mt-6 space-y-4">
            <input type="hidden" name="key" value={key} />
            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error === "locked"
                  ? LOCKED_MESSAGE
                  : error === "disabled"
                    ? "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ"
                    : "อีเมล/Username หรือรหัสผ่านไม่ถูกต้อง"}
              </p>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">อีเมล / Username</span>
              <input
                name="email"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                autoFocus
                className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">รหัสผ่าน</span>
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#04223a] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#073c5e]"
            >
              เข้าสู่ระบบ
            </button>
          </form>
          <Link href={`/staff-access/${key}/forgot`} className="mx-auto mt-4 flex min-h-10 w-fit items-center text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900">
            ลืมรหัสผ่าน?
          </Link>
        </div>
      </div>
    </div>
  );
}
