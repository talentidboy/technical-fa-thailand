import crypto from "node:crypto";
import { cookies } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { clearFailedLogins, clientIp } from "@/lib/auth/login-guard";
import { findAccount, type SignInAudience } from "@/lib/auth/sign-in";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { logError } from "@/lib/error-log";

// ลืมรหัสผ่าน: ขอรหัส OTP ทางอีเมล → ใส่รหัส 6 หลัก → ตั้งรหัสผ่านใหม่
// - ตอบเหมือนกันทุกกรณี ไม่บอกว่ามีบัญชีหรือไม่ (บัญชีที่ไม่มีจริงก็สร้างคำขอไว้ ใส่รหัสอะไรก็ผิด)
// - คำขอผูกกับเบราว์เซอร์ที่ขอด้วยคุกกี้ — รู้แค่รหัส 6 หลักอย่างเดียวใช้จากเครื่องอื่นไม่ได้
// - ฐานข้อมูลเก็บเฉพาะค่าแฮช · ใส่ผิดได้ 5 ครั้งต่อรหัส · จำกัดจำนวนครั้งที่ขอต่อบัญชีและต่อ IP
// นักกีฬา Talent ID ไม่ใช้ระบบนี้ (รหัสผ่านคือวันเกิด เจ้าหน้าที่ตั้งกลับให้)
export type ResetAudience = Exclude<SignInAudience, "player">;
export type ResetStep = "account" | "code" | "password" | "done";
export type ResetState = { step: ResetStep; identifier?: string; error?: string; notice?: string };

const COOKIE = "password_reset";
const MINUTE = 60_000;
export const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 60;
const MAX_PER_QUARTER = 3; // ต่อบัญชี ใน 15 นาที
const MAX_PER_DAY = 10; // ต่อบัญชี
const MAX_PER_IP = 30; // ต่อ IP ใน 1 ชั่วโมง

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const codeHash = (token: string, code: string) => sha(`${token}:${code}`);
const isEmail = (s: string | null | undefined): s is string => !!s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// บัญชี + อีเมลที่จะส่งรหัสไป — ผู้ฝึกสอนที่เข้าด้วย Username ใช้อีเมลในประวัติ (กรอกอีเมลนั้นแทน Username ก็ได้)
async function findTarget(identifier: string, who: ResetAudience) {
  const account = await findAccount(identifier, who);
  if (account) {
    if (!account.isActive) return null;
    if (isEmail(account.email)) return { userId: account.id, to: account.email };
    const coach = account.coachId ? await prisma.coach.findUnique({ where: { id: account.coachId }, select: { email: true } }) : null;
    return isEmail(coach?.email?.trim()) ? { userId: account.id, to: coach!.email!.trim() } : null;
  }
  if (who !== "coach" || !isEmail(identifier)) return null;
  const matches = await prisma.systemUser.findMany({
    where: { role: "COACH", isActive: true, coach: { email: { equals: identifier, mode: "insensitive" } } },
    select: { id: true, email: true },
    take: 2,
  });
  // อีเมลเดียวกันหลายคน หรือบัญชีนั้นมีอีเมลเข้าสู่ระบบของตัวเองอยู่แล้ว → ไม่เดา
  return matches.length === 1 && !isEmail(matches[0].email) ? { userId: matches[0].id, to: identifier } : null;
}

export async function requestCode(who: ResetAudience, rawIdentifier: string): Promise<ResetState> {
  const identifier = rawIdentifier.trim().toLowerCase();
  if (!identifier || identifier.length > 200) return { step: "account", error: "กรุณากรอกอีเมลหรือ Username" };

  const target = await findTarget(identifier, who);
  const ip = await clientIp();
  const now = Date.now();
  const mine = { OR: [{ identifier, audience: who }, ...(target ? [{ userId: target.userId }] : [])] };
  const since = (ms: number) => ({ createdAt: { gte: new Date(now - ms) } });
  const [last, quarter, day, byIp] = await Promise.all([
    prisma.passwordReset.findFirst({ where: { ...mine, ...since(COOLDOWN_SECONDS * 1000) }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    prisma.passwordReset.count({ where: { ...mine, ...since(15 * MINUTE) } }),
    prisma.passwordReset.count({ where: { ...mine, ...since(24 * 60 * MINUTE) } }),
    ip ? prisma.passwordReset.count({ where: { ip, ...since(60 * MINUTE) } }) : 0,
  ]);
  if (byIp >= MAX_PER_IP || day >= MAX_PER_DAY) return { step: "account", identifier, error: "ขอรหัสหลายครั้งเกินไป กรุณาลองใหม่ภายหลัง หรือติดต่อเจ้าหน้าที่" };
  if (quarter >= MAX_PER_QUARTER) return { step: "account", identifier, error: "ขอรหัสหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่" };
  if (last) {
    const wait = Math.max(1, Math.ceil((last.createdAt.getTime() + COOLDOWN_SECONDS * 1000 - now) / 1000));
    return { step: "account", identifier, error: `เพิ่งขอรหัสไป กรุณารออีก ${wait} วินาที` };
  }

  const token = crypto.randomBytes(32).toString("base64url");
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.passwordReset.create({
    data: { tokenHash: sha(token), audience: who, identifier, userId: target?.userId ?? null, codeHash: codeHash(token, code), ip, expiresAt: new Date(now + CODE_MINUTES * MINUTE) },
  });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 60 });

  // ส่งหลังตอบกลับแล้ว — เวลาตอบเท่ากันไม่ว่ามีบัญชีหรือไม่ · ส่งไม่สำเร็จบันทึกในหน้าข้อผิดพลาดของผู้ดูแลระบบ
  if (target) {
    after(() =>
      sendEmail({
        to: target.to,
        subject: `รหัสยืนยัน ${code} — ตั้งรหัสผ่านใหม่ FA Thailand`,
        html: mail(
          `<p>มีคำขอตั้งรหัสผ่านใหม่สำหรับบัญชี <b>${esc(identifier)}</b> ใส่รหัสนี้ในหน้าเว็บที่เปิดค้างไว้</p>
          <p style="font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #04223a; margin: 24px 0;">${code}</p>
          <p>รหัสใช้ได้ ${CODE_MINUTES} นาที และใช้ได้ครั้งเดียว</p>
          <p style="color: #64748b; font-size: 13px;">อย่าบอกรหัสนี้กับใคร เจ้าหน้าที่จะไม่ขอรหัสนี้จากคุณ ถ้าคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้ตามปกติ</p>`,
        ),
      }).catch((err) => logError({ source: "SERVER", message: `ส่งอีเมลรหัส OTP ไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`, path: "/forgot-password" })),
    );
  }
  return { step: "code", identifier };
}

async function currentRequest() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await prisma.passwordReset.findUnique({ where: { tokenHash: sha(token) } });
  return row && !row.usedAt && row.expiresAt > new Date() ? { token, row } : null;
}

// เปิดหน้าใหม่ระหว่างทาง (เช่น สลับไปดูอีเมลในมือถือแล้วหน้าเว็บโหลดใหม่) → กลับมาขั้นเดิม
export async function resetProgress(who: ResetAudience): Promise<ResetState> {
  const cur = await currentRequest();
  if (!cur || cur.row.audience !== who) return { step: "account" };
  if (!cur.row.verifiedAt && cur.row.attempts >= MAX_ATTEMPTS) return { step: "account", identifier: cur.row.identifier };
  return { step: cur.row.verifiedAt ? "password" : "code", identifier: cur.row.identifier };
}

const EXPIRED: ResetState = { step: "account", error: "รหัสหมดอายุแล้ว กรุณาขอรหัสใหม่" };

export async function checkCode(rawCode: string): Promise<ResetState> {
  const cur = await currentRequest();
  if (!cur) return EXPIRED;
  const { row, token } = cur;
  const identifier = row.identifier;
  if (row.verifiedAt) return { step: "password", identifier };
  // รับเลขไทยและช่องว่างที่ติดมาจากการคัดลอก
  const code = rawCode.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50)).replace(/\D/g, "");
  if (code.length !== 6) return { step: "code", identifier, error: "กรุณาใส่รหัส 6 หลัก" };

  // นับครั้งก่อนตรวจ ในคำสั่งเดียว — ยิงพร้อมกันหลายคำขอก็เกิน 5 ครั้งไม่ได้
  const counted = await prisma.passwordReset.updateMany({ where: { id: row.id, usedAt: null, attempts: { lt: MAX_ATTEMPTS } }, data: { attempts: { increment: 1 } } });
  const TOO_MANY: ResetState = { step: "account", identifier, error: "ใส่รหัสผิดครบ 5 ครั้งแล้ว กรุณาขอรหัสใหม่" };
  if (counted.count === 0) return TOO_MANY;
  const ok = crypto.timingSafeEqual(Buffer.from(codeHash(token, code)), Buffer.from(row.codeHash)) && row.userId !== null;
  if (!ok) {
    const left = MAX_ATTEMPTS - row.attempts - 1;
    return left <= 0 ? TOO_MANY : { step: "code", identifier, error: `รหัสไม่ถูกต้อง ลองได้อีก ${left} ครั้ง` };
  }
  // ผ่านแล้วให้เวลาตั้งรหัสผ่านอีก 15 นาที
  await prisma.passwordReset.update({ where: { id: row.id }, data: { verifiedAt: new Date(), expiresAt: new Date(Date.now() + 15 * MINUTE) } });
  return { step: "password", identifier };
}

export async function setNewPassword(password: string, confirm: string): Promise<ResetState> {
  const cur = await currentRequest();
  if (!cur?.row.verifiedAt || !cur.row.userId) return EXPIRED;
  const { row } = cur;
  const userId = row.userId!;
  const stay = (error: string): ResetState => ({ step: "password", identifier: row.identifier, error });
  if (password.length < 8) return stay("รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร");
  if (Buffer.byteLength(password) > 72) return stay("รหัสผ่านยาวเกินไป");
  if (password !== confirm) return stay("รหัสผ่านทั้งสองช่องไม่ตรงกัน");

  const passwordHash = await hashPassword(password);
  const user = await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordReset.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count === 0) return null;
    // ถูกระงับระหว่างทาง → ไม่เปลี่ยน
    const changed = await tx.systemUser.updateMany({ where: { id: userId, isActive: true }, data: { passwordHash } });
    if (changed.count === 0) return null;
    // ออกจากระบบทุกเครื่อง + รหัส OTP อื่นที่ยังค้างของบัญชีนี้ใช้ไม่ได้อีก
    await tx.session.deleteMany({ where: { userId } });
    await tx.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
    return tx.systemUser.findUnique({ where: { id: userId }, select: { email: true, coachId: true, coach: { select: { email: true } } } });
  });
  (await cookies()).delete(COOKIE);
  if (!user) return EXPIRED;

  await clearFailedLogins(user.email);
  await audit(user.email, "ACCOUNT_RESET", { coachId: user.coachId, summary: "ตั้งรหัสผ่านใหม่เองด้วยรหัส OTP ทางอีเมล" });
  const to = isEmail(user.email) ? user.email : user.coach?.email?.trim();
  if (isEmail(to)) {
    after(() =>
      sendEmail({
        to,
        subject: "รหัสผ่านของคุณถูกเปลี่ยนแล้ว — FA Thailand",
        html: mail(`<p>รหัสผ่านของบัญชี <b>${esc(user.email)}</b> ถูกเปลี่ยนแล้ว และออกจากระบบทุกเครื่องแล้ว</p><p>ถ้าคุณไม่ได้เป็นคนเปลี่ยน กรุณาตั้งรหัสผ่านใหม่จากปุ่ม “ลืมรหัสผ่าน?” แล้วติดต่อเจ้าหน้าที่ทันที</p>`),
      }).catch((err) => console.error("[password-reset] ส่งอีเมลแจ้งเปลี่ยนรหัสไม่สำเร็จ", err)),
    );
  }
  return { step: "done", identifier: user.email };
}

const mail = (body: string) => `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #0f172a; line-height: 1.6;"><h2 style="color: #04223a;">FA Thailand</h2>${body}</div>`;
