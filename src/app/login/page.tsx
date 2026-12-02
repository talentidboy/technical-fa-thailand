import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAcademyUser, getCurrentUser } from "@/lib/auth";
import { COVER_URL } from "@/lib/brand";
import { ArrowLeft, ChevronRight, Shield, ShieldCheck, User } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { STAFF_DEVICE_COOKIE, isStaffLoginKey, isStaffRole, staffLoginPath } from "@/lib/auth/staff-login";

export const metadata = pageMeta({ title: "เข้าสู่ระบบ", description: "เลือกทางเข้าสู่ระบบ: ศูนย์อบรมผู้ฝึกสอน หรือพอร์ทัลอคาเดมี สมาคมกีฬาฟุตบอลแห่งประเทศไทย", path: "/login" });

// บัญชีโค้ชกับบัญชีอคาเดมีแยกกันคนละส่วน คนละทางเข้า (อีเมลเดียวกันมีได้ทั้งสองบัญชี) → หน้านี้ให้เลือกทางเข้า ไม่มีฟอร์มของตัวเอง
// ยังต้องมีหน้านี้ไว้ เพราะหน้าที่ต้องล็อกอินพามาที่นี่เมื่อยังไม่ได้เข้าสู่ระบบ
const ENTRANCES = [
  { href: "/coach-center/login", icon: User, title: "ผู้ฝึกสอน", text: "ศูนย์อบรมผู้ฝึกสอน — ใบอนุญาต ประวัติการอบรม สมัครหลักสูตร" },
  { href: "/academies/login", icon: Shield, title: "อคาเดมี", text: "พอร์ทัลอคาเดมี — ข้อมูลอคาเดมี ทีม และใบอนุญาต FAT" },
];

export default async function LoginPage() {
  const currentUser = await getCurrentUser();
  if (currentUser) redirect(isStaffRole(currentUser.role) ? "/admin" : "/me");
  if (await getAcademyUser()) redirect("/academies/portal");

  const userCount = await prisma.systemUser.count();
  if (userCount === 0) {
    redirect("/setup");
  }

  // เครื่องที่เจ้าหน้าที่เคยเข้าสู่ระบบผ่านลิงก์ลับ (session หมดอายุแล้วถูกพามาหน้านี้) → มีปุ่มไปหน้าเข้าสู่ระบบเจ้าหน้าที่ · เครื่องอื่นไม่เห็น
  const staffDevice = (await cookies()).get(STAFF_DEVICE_COOKIE)?.value;
  const staffHref = staffDevice && isStaffLoginKey(staffDevice) ? staffLoginPath() : null;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="absolute inset-0">
        <Image src={COVER_URL} alt="สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority className="object-cover" />
        <div className="absolute inset-0 bg-linear-to-br from-indigo-950/90 via-indigo-900/85 to-indigo-700/90" />
      </div>
      <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-amber-600 via-amber-400 to-amber-600" />

      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="h-1.5 bg-linear-to-r from-amber-500 via-amber-300 to-amber-500" />
        <div className="p-8">
          <Link href="/technical" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700">
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าแรก
          </Link>

          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            <BrandLogo tone="navy" className="h-12" />
            <h1 className="mt-2 text-lg font-bold text-slate-900">FA Thailand Technical</h1>
            <p className="text-xs font-medium uppercase tracking-wide text-amber-600">เข้าสู่ระบบ</p>
            <p className="text-sm text-slate-500">เลือกประเภทบัญชีของคุณ</p>
          </div>

          <ul className="mt-6 space-y-3">
            {ENTRANCES.map(({ href, icon: Icon, title, text }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex items-center gap-3 rounded-xl p-4 ring-1 ring-slate-200 transition-colors hover:bg-indigo-50/50 hover:ring-indigo-300"
                >
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{title}</span>
                    <span className="block text-xs leading-relaxed text-slate-500">{text}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 flex-none text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                </Link>
              </li>
            ))}
          </ul>

          {staffHref && (
            <Link
              href={staffHref}
              className="mt-3 flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-50 text-sm font-semibold text-[#04223a] ring-1 ring-slate-200 hover:bg-slate-100"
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
