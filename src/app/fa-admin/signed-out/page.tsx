import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getFaUser } from "@/lib/auth";
import { FA_DEVICE_COOKIE, faLoginKey, faLoginPath } from "@/lib/auth/staff-login";

export const metadata: Metadata = { title: "ระบบจัดการเว็บ FA Thailand", robots: { index: false, follow: false } };

// เปิดหลังบ้านเว็บ FA Thailand โดยยังไม่ได้เข้าสู่ระบบ (หรือ session หมดอายุ)
// เครื่องที่เคยเข้าสู่ระบบผ่านลิงก์ลับ (มีคุกกี้จำเครื่องตรงกับ key ปัจจุบัน) เห็นปุ่มไปหน้าเข้าสู่ระบบ · เครื่องอื่นเห็นเพียงข้อความ
export default async function FaSignedOut() {
  if (await getFaUser()) redirect("/fa-admin");
  const known = (await cookies()).get(FA_DEVICE_COOKIE)?.value === faLoginKey();
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F2F5F9] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <BrandLogo tone="navy" className="mx-auto h-12" />
        <h1 className="mt-4 text-lg font-bold text-[#041627]">ระบบจัดการเว็บ FA Thailand</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {known ? "หมดเวลาการเข้าสู่ระบบ — เข้าสู่ระบบอีกครั้งเพื่อทำงานต่อ" : "ต้องเข้าสู่ระบบผ่านลิงก์ที่ได้รับจากผู้ดูแลระบบ"}
        </p>
        {known ? (
          <Link href={faLoginPath()} className="mt-6 flex h-11 items-center justify-center rounded-lg bg-[#041627] text-sm font-semibold text-white hover:bg-[#0C3A5D]">
            เข้าสู่ระบบ
          </Link>
        ) : (
          <Link href="/" className="mt-6 inline-flex text-sm font-medium text-[#0C3A5D] hover:underline">
            ไปหน้าแรก FA Thailand
          </Link>
        )}
      </div>
    </div>
  );
}
