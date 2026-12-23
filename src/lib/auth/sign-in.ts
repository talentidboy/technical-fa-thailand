import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { clearFailedLogins, loginLocked, recordFailedLogin } from "@/lib/auth/login-guard";
import { STAFF_DEVICE_COOKIE, staffLoginKey } from "@/lib/auth/staff-login";

// บัญชีแต่ละประเภทแยกกันคนละส่วน คนละทางเข้า — อีเมลเดียวกันมีได้หลายบัญชี (คนละประเภท) แต่ละหน้าหาเฉพาะบัญชีประเภทของตัวเอง
// coach   = ศูนย์อบรมผู้ฝึกสอน (/coach-center/login) → หน้าของฉัน
// academy = พอร์ทัลอคาเดมี (/academies/login) → พอร์ทัล
// staff   = ลิงก์ลับของแอดมิน/เจ้าหน้าที่ (lib/auth/staff-login.ts) → หน้าเลือกระบบจัดการ
// player  = นักกีฬา Talent ID (/talent-id/login) → หน้าของนักกีฬา
// scout   = สเกาต์ Talent ID (/talent-id/scout/login) → อีเวนต์ที่ได้รับมอบหมาย
// instructor = วิทยากรศูนย์อบรมผู้ฝึกสอน (/instructor/login) → พอร์ทัลวิทยากร
// fa      = หลังบ้านเว็บ FA Thailand (/fa-admin/login · แอดมิน + เจ้าหน้าที่เว็บ FA Thailand) → /fa-admin
export type SignInAudience = "coach" | "academy" | "staff" | "player" | "scout" | "instructor" | "fa";

const HOME: Record<SignInAudience, string> = { coach: "/me", academy: "/academies/portal", staff: "/admin", player: "/talent-id/me", scout: "/talent-id/scout", instructor: "/instructor", fa: "/fa-admin" };

// ไม่พบบัญชี → ยังตรวจรหัสกับค่านี้ ให้เวลาตอบเท่ากับรหัสผิด (เดาจากเวลาไม่ได้ว่าอีเมลนี้มีบัญชีหรือไม่)
const DUMMY_HASH = "$2b$10$KfX0alNChtqz843xFt/qdOdWYgBBD6G.vMIS2nYdI0B6DW.e3fw.u";

export function findAccount(email: string, audience: SignInAudience) {
  if (audience === "staff") return prisma.systemUser.findFirst({ where: { email, role: { in: ["ADMIN", "STAFF"] } } });
  // อีเมลหนึ่งเป็นได้ทั้ง ADMIN และ FA_STAFF ไม่ได้ (หน้าเพิ่มผู้ใช้ของหลังบ้าน FA Thailand กันไว้) — ADMIN มาก่อนเผื่อมีข้อมูลเก่าซ้ำ
  if (audience === "fa") return prisma.systemUser.findFirst({ where: { email, OR: [{ role: { in: ["ADMIN", "FA_STAFF"] } }, { role: "STAFF", permissions: { contains: "fa-site" } }] }, orderBy: { role: "asc" } });
  return prisma.systemUser.findUnique({ where: { email_role: { email, role: ({ coach: "COACH", academy: "ACADEMY", player: "PLAYER", scout: "SCOUT", instructor: "INSTRUCTOR" } as const)[audience] } } });
}

// next = หน้าที่จะพาไปหลังเข้าสู่ระบบ (ผู้เรียกต้องตรวจแล้วว่าเป็นหน้าในเว็บเรา) · เข้าไม่สำเร็จก็ยังจำไว้
export async function signIn(formData: FormData, loginPath: string, audience: SignInAudience, next?: string | null): Promise<never> {
  const keep = next ? `&next=${encodeURIComponent(next)}` : "";
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (await loginLocked(email)) redirect(`${loginPath}?error=locked${keep}`);
  const user = await findAccount(email, audience);
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordOk) {
    await recordFailedLogin(email);
    redirect(`${loginPath}?error=1${keep}`);
  }
  await clearFailedLogins(email);
  if (!user.isActive) redirect(`${loginPath}?error=disabled${keep}`);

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
  }
  redirect(next ?? HOME[audience]);
}
