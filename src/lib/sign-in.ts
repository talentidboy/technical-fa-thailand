import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { clearFailedLogins, loginLocked, recordFailedLogin } from "@/lib/login-guard";
import { STAFF_DEVICE_COOKIE, isStaffRole, staffLoginKey } from "@/lib/staff-login";

// หน้าเข้าสู่ระบบสาธารณะ (/login · ศูนย์อบรมผู้ฝึกสอน · อคาเดมี) รับเฉพาะโค้ช + อคาเดมี แล้วพาไปหน้าของบัญชีนั้นเอง
// (เดิมแยกตามประเภท → โค้ชที่กด "เข้าสู่ระบบ" จากหน้าแรกต้องกรอกรหัสแล้วเจอข้อความผิดพลาดก่อนถึงจะรู้ว่าต้องไปอีกหน้า)
// แอดมิน/เจ้าหน้าที่เข้าได้เฉพาะลิงก์ลับ (audience "staff" — ดู lib/staff-login.ts)
// ประเภทบัญชีไม่ตรงกับหน้า → ตอบ "รหัสไม่ถูกต้อง" + นับเป็นครั้งที่ผิด เหมือนรหัสผิดทุกประการ (ตรวจรหัสก่อนเสมอ เวลาตอบจึงเท่ากัน)
export async function signIn(formData: FormData, loginPath: string, audience: "public" | "staff" = "public"): Promise<never> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (await loginLocked(email)) redirect(`${loginPath}?error=locked`);
  const user = await prisma.systemUser.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash)) || isStaffRole(user.role) !== (audience === "staff")) {
    await recordFailedLogin(email);
    redirect(`${loginPath}?error=1`);
  }
  await clearFailedLogins(email);
  if (!user.isActive) redirect(`${loginPath}?error=disabled`);

  await prisma.systemUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  if (audience === "staff") {
    (await cookies()).set(STAFF_DEVICE_COOKIE, staffLoginKey(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/login",
      maxAge: 60 * 60 * 24 * 365,
    });
    redirect("/admin");
  }
  redirect(user.role === "COACH" ? "/me" : "/academies/portal");
}
