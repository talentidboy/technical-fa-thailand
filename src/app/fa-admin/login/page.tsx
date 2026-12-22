import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getFaUser, getSessionUser } from "@/lib/auth";
import { LOCKED_MESSAGE } from "@/lib/auth/login-guard";
import { btn, cardCls, inputCls, labelCls } from "@/components/fa-admin/ui";
import { faLogin } from "./actions";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบจัดการเว็บ FA Thailand",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// หน้าเข้าสู่ระบบหลังบ้านเว็บ FA Thailand (/fa-admin/login) — เปิดหลังบ้านโดยยังไม่ได้เข้าสู่ระบบจะถูกพามาที่นี่
// รับเฉพาะบัญชีผู้ดูแลระบบและเจ้าหน้าที่เว็บ FA Thailand · บัญชีอื่น (เช่น เจ้าหน้าที่ฝ่ายเทคนิค) ที่ล็อกอินอยู่เห็นข้อความว่าใช้ระบบนี้ไม่ได้
export default async function FaLoginPage({ searchParams }: { searchParams: Promise<{ error?: "1" | "disabled" | "locked" }> }) {
  if (await getFaUser()) redirect("/fa-admin");
  const other = await getSessionUser();
  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-adm-bg px-4 text-adm-ink">
      <div className="w-full max-w-sm">
        <Link href="/" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-adm-soft hover:text-adm-ink">
          <ArrowLeft className="h-3.5 w-3.5" />
          หน้าแรก FA Thailand
        </Link>
        <div className={`mt-3 p-8 ${cardCls}`}>
          <div className="flex flex-col items-center gap-2 text-center">
            <BrandLogo tone="navy" className="h-12" />
            <h1 className="normal-case mt-3 text-xl font-semibold">ระบบจัดการเว็บ FA Thailand</h1>
            <p className="text-[15px] text-adm-soft">ข่าว และฟุตบอลทีมชาติไทย</p>
          </div>
          {other && !error && (
            <p className="mt-6 rounded-lg bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-800">
              บัญชี {other.email} ที่เข้าสู่ระบบอยู่ ใช้ระบบจัดการเว็บ FA Thailand ไม่ได้ — เข้าสู่ระบบด้วยบัญชีของเว็บ FA Thailand
            </p>
          )}
          <form action={faLogin} className="mt-7 space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error === "locked" ? LOCKED_MESSAGE : error === "disabled" ? "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง"}
              </p>
            )}
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>อีเมล</span>
              <input name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus className={inputCls} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>รหัสผ่าน</span>
              <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
            </label>
            <button type="submit" className={`${btn.primary} w-full`}>
              เข้าสู่ระบบ
            </button>
          </form>
          <Link href="/forgot-password/fa" className="mx-auto mt-4 flex min-h-10 w-fit items-center text-sm text-adm-soft underline underline-offset-4 hover:text-adm-ink">
            ลืมรหัสผ่าน?
          </Link>
        </div>
      </div>
    </div>
  );
}
