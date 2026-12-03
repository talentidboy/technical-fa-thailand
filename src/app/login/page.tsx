import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAcademyUser, getCurrentUser } from "@/lib/auth";
import { STAFF_DEVICE_COOKIE, isStaffLoginKey, isStaffRole, staffLoginPath } from "@/lib/auth/staff-login";

export const metadata: Metadata = { title: "เข้าสู่ระบบ", robots: { index: false, follow: false } };

// /login ไม่มีหน้าของตัวเองแล้ว (ผู้ฝึกสอน/อคาเดมี/นักกีฬา/สเกาต์ มีทางเข้าของแต่ละระบบ) — เหลือไว้เป็นทางผ่านเท่านั้น
// หน้าจัดการที่ยังไม่ได้ล็อกอินพามาที่นี่ → เครื่องที่เจ้าหน้าที่เคยเข้าสู่ระบบผ่านลิงก์ลับ (คุกกี้ staff_device) ไปหน้าเข้าสู่ระบบแอดมินทันที
// เครื่องอื่นกลับหน้าแรก — ไม่เปิดเผยลิงก์ลับ (lib/auth/staff-login.ts)
export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(isStaffRole(user.role) ? "/admin" : "/me");
  if (await getAcademyUser()) redirect("/academies/portal");
  if ((await prisma.systemUser.count()) === 0) redirect("/setup");

  const staffDevice = (await cookies()).get(STAFF_DEVICE_COOKIE)?.value;
  redirect(staffDevice && isStaffLoginKey(staffDevice) ? staffLoginPath() : "/");
}
