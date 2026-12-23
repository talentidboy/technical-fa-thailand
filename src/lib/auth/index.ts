import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "../prisma";
import { can, canManage, type Area } from "./permissions";

const COOKIE_NAME = "session_token";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: number) {
  const sessionToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await prisma.session.create({ data: { sessionToken, userId, expiresAt } });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { sessionToken: token } });
  }
  cookieStore.delete(COOKIE_NAME);
}

// ผู้ใช้จาก session ทุกประเภท (ใช้ภายใน + Talent ID ตรวจบัญชีนักกีฬา) — ระบบหลักใช้ getCurrentUser()
// cache: ในคำขอเดียว layout + หน้า + ส่วนย่อยเรียกซ้ำได้โดยถามฐานข้อมูลครั้งเดียว (ข้ามคำขอไม่จำ — ล็อกเอาต์/ระงับบัญชีมีผลทันทีเหมือนเดิม)
export const getSessionUser = cache(async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { sessionToken: token },
    // ทุกคำขอที่ล็อกอินผ่านจุดนี้ — ดึงแค่แถวผู้ใช้ (เดิมดึงประวัติผู้ฝึกสอนทั้งแถวมาด้วยแต่ไม่มีที่ใช้)
    include: { user: true },
  });

  if (!session || session.expiresAt.getTime() < Date.now()) {
    return null;
  }

  // บัญชีที่ถูกระงับ (isActive = false) ให้ล็อกเอาต์ทันทีตั้งแต่ request ถัดไป ไม่ต้องรอ session หมดอายุ
  if (!session.user.isActive) {
    return null;
  }

  return session.user;
});

// ผู้ใช้ของระบบหลัก (แอดมิน / เจ้าหน้าที่ / โค้ช)
// บัญชีอคาเดมี (ACADEMY) ถือว่า "ยังไม่ได้ล็อกอิน" ในทุกส่วนของระบบหลัก — หน้าแอดมินหลายหน้ากันเฉพาะบทบาทโค้ช
// การตัดที่จุดนี้จุดเดียวจึงกันบัญชีอคาเดมีไม่ให้เข้าข้อมูลส่วนอื่นได้ทั้งหมด · พอร์ทัลอคาเดมีใช้ getAcademyUser()
// บัญชีนักกีฬา (PLAYER) และสเกาต์ (SCOUT) ของ Talent ID ก็เช่นกัน — ใช้ได้เฉพาะ /talent-id/me และ /talent-id/scout (lib/talent-id/data.ts)
// บัญชีวิทยากร (INSTRUCTOR) ใช้ได้เฉพาะพอร์ทัลวิทยากร /instructor (getInstructorUser)
// บัญชีเจ้าหน้าที่เว็บ FA Thailand (FA_STAFF) ใช้ได้เฉพาะหลังบ้านเว็บสมาคมฯ /fa-admin (getFaUser) — แยกจากระบบจัดการฝ่ายเทคนิค
export async function getCurrentUser() {
  const user = await getSessionUser();
  return user && !["ACADEMY", "PLAYER", "SCOUT", "INSTRUCTOR", "FA_STAFF"].includes(user.role) ? user : null;
}

// หลังบ้านเว็บ FA Thailand (/fa-admin): ผู้ดูแลระบบ (ADMIN) เจ้าหน้าที่เว็บ FA Thailand (FA_STAFF) หรือเจ้าหน้าที่ฝ่ายเทคนิค (STAFF) ที่ได้รับสิทธิ์ส่วนนี้
export async function getFaUser() {
  const user = await getSessionUser();
  return can(user, "fa-site") ? user : null;
}

export async function requireFaUser() {
  const user = await getFaUser();
  if (!user) redirect("/fa-admin/login");
  return user;
}

// บัญชีวิทยากร + ข้อมูลวิทยากรที่ผูกไว้ (พอร์ทัล /instructor · เมนู "งานวิทยากร" ใน /me) — วิทยากรที่ถูกพักงานเข้าไม่ได้
export const getInstructorUser = cache(async function getInstructorUser() {
  const user = await getSessionUser();
  if (!user) return null;
  // ผู้ฝึกสอนที่แอดมินดึงมาเป็นวิทยากร ใช้บัญชีผู้ฝึกสอนเดิม · วิทยากรภายนอกใช้บัญชี INSTRUCTOR
  const where = user.role === "INSTRUCTOR" ? { userId: user.id } : user.role === "COACH" && user.coachId ? { coachId: user.coachId } : null;
  if (!where) return null;
  const instructor = await prisma.instructor.findUnique({ where });
  return instructor && instructor.isActive ? { user, instructor } : null;
});

export async function requireInstructor() {
  const me = await getInstructorUser();
  if (!me) redirect("/instructor/login");
  return me;
}

// บัญชีผู้ดูแลอคาเดมี + สถานะการเป็นผู้ดูแล (ใช้เฉพาะพอร์ทัล /academies/portal)
export const getAcademyUser = cache(async function getAcademyUser() {
  const user = await getSessionUser();
  if (!user || user.role !== "ACADEMY") return null;
  const member = await prisma.academyMember.findUnique({ where: { userId: user.id }, include: { academy: true } });
  return member ? { user, member } : null;
});

export type CurrentUser = NonNullable<
  Awaited<ReturnType<typeof getCurrentUser>>
>;

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// แอดมินหรือเจ้าหน้าที่เท่านั้น (โค้ชที่ล็อกอินแล้วเข้าไม่ได้) — ข้อมูลภายใน เช่น Talent ID ไฟล์ส่งออก ใบประกาศของผู้อื่น
export async function requireStaff() {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "STAFF") redirect(user.role === "COACH" ? "/me" : "/technical");
  return user;
}

// ต้องมีสิทธิ์เข้าส่วนนั้น (เรียกในทุกหน้าและทุกคำสั่งของส่วนนั้น — layout อย่างเดียวกันไม่ได้ เพราะเปลี่ยนหน้าภายใน layout เดิมไม่เรียกซ้ำ)
export async function requireArea(area: Area) {
  const user = await requireStaff();
  if (!can(user, area)) redirect(`/admin?denied=${area}`);
  return user;
}

// จัดการข้อมูลศูนย์อบรมผู้ฝึกสอน (แก้ไข อนุมัติ ลบ ออกใบประกาศ) — ผู้ดูแลระบบ หรือเจ้าหน้าที่ที่ได้สิทธิ์ "จัดการ"
export async function requireCoachManager() {
  const user = await requireUser();
  if (!canManage(user, "coach")) throw new Error("บัญชีของคุณไม่มีสิทธิ์จัดการข้อมูลศูนย์อบรมผู้ฝึกสอน");
  return user;
}

// หน้าที่ต้องมีสิทธิ์จัดการ: ไม่มีสิทธิ์ → พากลับหน้าภาพรวม (ไม่โยน error ให้ไปขึ้นในบันทึกข้อผิดพลาด)
export async function requireCoachManagerPage() {
  const user = await requireArea("coach");
  if (!canManage(user, "coach")) redirect("/dashboard");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new Error("เฉพาะผู้ดูแลระบบเท่านั้นที่ทำรายการนี้ได้");
  }
  return user;
}

export async function requireCoach() {
  const user = await getCurrentUser();
  if (!user) redirect("/coach-center/login");
  if (user.role !== "COACH" || !user.coachId) {
    redirect("/dashboard");
  }
  return user;
}
