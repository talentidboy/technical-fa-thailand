import { BrandLogo } from "@/components/BrandLogo";
import { LOCKED_MESSAGE } from "@/lib/login-guard";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { login } from "./actions";
import { COVER_URL } from "@/lib/brand";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { cookies } from "next/headers";
import { ForgotPassword } from "@/components/academy/AuthFields";
import { pageMeta } from "@/lib/seo";
import { STAFF_DEVICE_COOKIE, isStaffLoginKey, staffLoginPath } from "@/lib/staff-login";

export const metadata = pageMeta({ title: "เข้าสู่ระบบ", description: "เข้าสู่ระบบสำหรับผู้ฝึกสอนและอคาเดมี สมาคมกีฬาฟุตบอลแห่งประเทศไทย", path: "/login" });

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: "1" | "disabled" | "locked" }>;
}) {
  const currentUser = await getCurrentUser();
  if (currentUser) {
    redirect(currentUser.role === "COACH" ? "/me" : currentUser.role === "ACADEMY" ? "/academies/portal" : "/admin");
  }

  const userCount = await prisma.systemUser.count();
  if (userCount === 0) {
    redirect("/setup");
  }

  const { error } = await searchParams;
  // เครื่องที่เจ้าหน้าที่เคยเข้าสู่ระบบผ่านลิงก์ลับ (session หมดอายุแล้วถูกพามาหน้านี้) → มีปุ่มไปหน้าเข้าสู่ระบบเจ้าหน้าที่ · เครื่องอื่นไม่เห็น
  const staffDevice = (await cookies()).get(STAFF_DEVICE_COOKIE)?.value;
  const staffHref = staffDevice && isStaffLoginKey(staffDevice) ? staffLoginPath() : null;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="absolute inset-0">
        <Image
          src={COVER_URL}
          alt="สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-br from-indigo-950/90 via-indigo-900/85 to-indigo-700/90" />
      </div>
      <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-amber-600 via-amber-400 to-amber-600" />

      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="h-1.5 bg-linear-to-r from-amber-500 via-amber-300 to-amber-500" />
        <div className="p-8">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าแรก
          </Link>

          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            <BrandLogo tone="navy" className="h-12" />
            <h1 className="mt-2 text-lg font-bold text-slate-900">
              FA Thailand Technical
            </h1>
            <p className="text-xs font-medium uppercase tracking-wide text-amber-600">
              เข้าสู่ระบบ
            </p>
            <p className="text-sm text-slate-500">
              ผู้ฝึกสอน · อคาเดมี — ระบบพาไปหน้าของบัญชีคุณเอง
            </p>
          </div>

          <form action={login} className="mt-6 space-y-4">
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
              <span className="text-sm font-medium text-slate-700">
                อีเมล / Username
              </span>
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
              <span className="text-sm font-medium text-slate-700">
                รหัสผ่าน
              </span>
              <input
                name="password"
                type="password"
                required
                className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-indigo-200 transition-colors hover:bg-indigo-700"
            >
              เข้าสู่ระบบ
            </button>
          </form>
          <ForgotPassword who="ชื่อ-นามสกุล (หรือชื่ออคาเดมี) และอีเมลที่ใช้สมัคร" />
          {staffHref && (
            <Link
              href={staffHref}
              className="mt-2 flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-50 text-sm font-semibold text-[#04223a] ring-1 ring-slate-200 hover:bg-slate-100"
            >
              <ShieldCheck className="h-4 w-4" />
              เข้าสู่ระบบเจ้าหน้าที่
            </Link>
          )}

          <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            ยังไม่มีบัญชี?{" "}
            <Link href="/register" className="font-semibold text-indigo-700 hover:underline">
              สมัครผู้ฝึกสอน
            </Link>
            {" · "}
            <Link href="/academies/register" className="font-semibold text-indigo-700 hover:underline">
              สมัครอคาเดมี
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
