import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { clearFailedLogins, loginLocked, recordFailedLogin } from "@/lib/login-guard";

// ทุกหน้าเข้าสู่ระบบ (/login · ศูนย์อบรมผู้ฝึกสอน · อคาเดมี) รับได้ทุกบัญชี แล้วพาไปหน้าของบัญชีนั้นเอง
// เดิมแยกตามประเภท → โค้ชที่กด "เข้าสู่ระบบ" จากหน้าแรกต้องกรอกรหัสแล้วเจอข้อความผิดพลาดก่อนถึงจะรู้ว่าต้องไปอีกหน้า
// staffHome: แอดมิน/เจ้าหน้าที่เข้าจากหน้าอคาเดมี → หน้าจัดการอคาเดมี · จากหน้าอื่น → หน้าเลือกระบบจัดการ
export async function signIn(formData: FormData, loginPath: string, staffHome = "/admin"): Promise<never> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (await loginLocked(email)) redirect(`${loginPath}?error=locked`);
  const user = await prisma.systemUser.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    await recordFailedLogin(email);
    redirect(`${loginPath}?error=1`);
  }
  await clearFailedLogins(email);
  if (!user.isActive) redirect(`${loginPath}?error=disabled`);

  await prisma.systemUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  redirect(user.role === "COACH" ? "/me" : user.role === "ACADEMY" ? "/academies/portal" : staffHome);
}
