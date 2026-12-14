"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, hashPassword } from "@/lib/auth";
import { signIn } from "@/lib/auth/sign-in";
import type { FormResult } from "@/components/ui/ResultForm";
import { cleanNationalId, dobPassword, isGender, isNationalId, POSITIONS, resultVisible } from "@/lib/talent-id/constants";
import { followDobPassword, getPlayerUser, nextPlayerCode, requirePlayer } from "@/lib/talent-id/data";

// บัญชีนักกีฬา Talent ID (role PLAYER) — สมัคร/เข้าสู่ระบบ/แก้ข้อมูล/สมัครอีเวนต์/ตอบรับสิทธิ์

const text = (fd: FormData, k: string) =>
  String(fd.get(k) ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
const opt = (fd: FormData, k: string) => text(fd, k) || null;
const int = (fd: FormData, k: string) => {
  const n = Number(text(fd, k));
  return text(fd, k) && Number.isFinite(n) ? Math.round(n) : null;
};
const fail = (e: unknown): FormResult => ({ ok: false, error: e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ" });

// ชื่อผู้ใช้ = เลขบัตรประชาชน (พิมพ์มีขีด/เว้นวรรคได้) · รหัสผ่าน = วันเกิด ววดดปปปป ค.ศ. (พิมพ์ปี พ.ศ. หรือมี / ก็รับ)
// บัญชีเดิมที่สมัครด้วยอีเมล ยังเข้าด้วยอีเมล + รหัสผ่านเดิมได้
export async function playerLogin(fd: FormData) {
  const name = text(fd, "username");
  const nid = cleanNationalId(name);
  const byId = !name.includes("@") && nid.length > 0;
  let password = String(fd.get("password") ?? "");
  if (byId) {
    const digits = password.replace(/[\s/.-]/g, "");
    if (/^\d{8}$/.test(digits)) {
      const year = Number(digits.slice(4));
      password = year > 2400 ? `${digits.slice(0, 4)}${year - 543}` : digits;
    }
  }
  const f = new FormData();
  f.set("email", byId ? nid : name);
  f.set("password", password);
  await signIn(f, "/talent-id/login", "player");
}

export async function playerLogout() {
  await destroySession();
  redirect("/talent-id");
}

// ข้อมูลโปรไฟล์ที่นักกีฬากรอกเอง (เพศแก้ไม่ได้หลังสมัคร — ใช้แยกฐานข้อมูลชาย/หญิง)
function profile(fd: FormData) {
  const firstName = text(fd, "firstName");
  const lastName = text(fd, "lastName");
  const dob = text(fd, "dob");
  if (!firstName || !lastName) throw new Error("กรุณากรอกชื่อและนามสกุล");
  if (!dob) throw new Error("กรุณากรอกวันเกิด");
  const dobDate = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(dobDate.getTime()) || dobDate.getUTCFullYear() < 1980 || dobDate > new Date()) throw new Error("วันเกิดไม่ถูกต้อง");
  const pos = text(fd, "position");
  const pos2 = text(fd, "position2");
  const foot = text(fd, "foot");
  const height = int(fd, "heightCm");
  const weight = int(fd, "weightKg");
  if (height != null && (height < 90 || height > 230)) throw new Error("ส่วนสูงไม่ถูกต้อง (ซม.)");
  if (weight != null && (weight < 15 || weight > 150)) throw new Error("น้ำหนักไม่ถูกต้อง (กก.)");
  return {
    firstName,
    lastName,
    nickname: opt(fd, "nickname"),
    nameEn: opt(fd, "nameEn"),
    dob: dobDate,
    birthYear: dobDate.getUTCFullYear(),
    position: pos in POSITIONS ? pos : null,
    position2: pos2 in POSITIONS && pos2 !== pos ? pos2 : null,
    foot: ["R", "L", "B"].includes(foot) ? foot : null,
    heightCm: height,
    weightKg: weight,
    club: opt(fd, "club"),
    school: opt(fd, "school"),
    province: opt(fd, "province"),
    phone: opt(fd, "phone"),
    guardianName: opt(fd, "guardianName"),
    guardianPhone: opt(fd, "guardianPhone"),
    email: contactEmail(fd),
    lineId: opt(fd, "lineId"),
  };
}

// อีเมลติดต่อ (ไม่บังคับ)
function contactEmail(fd: FormData) {
  const email = text(fd, "email").toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");
  return email || null;
}

// สมัครบัญชีนักกีฬา + สร้าง Player ID ในขั้นตอนเดียว → เข้าสู่ระบบทันที
// ชื่อผู้ใช้ = เลขบัตรประชาชน · รหัสผ่าน = วันเกิด (ไม่ต้องตั้งรหัสเอง)
export async function registerPlayer(fd: FormData): Promise<FormResult> {
  try {
    const nationalId = cleanNationalId(fd.get("nationalId"));
    const gender = text(fd, "gender");
    if (!isNationalId(nationalId)) throw new Error("เลขบัตรประชาชนไม่ถูกต้อง (13 หลัก)");
    if (!isGender(gender)) throw new Error("กรุณาเลือกเพศ");
    const data = profile(fd);
    if (!data.guardianName || !data.guardianPhone) throw new Error("กรุณากรอกชื่อและเบอร์โทรผู้ปกครอง");
    if (fd.get("consent") !== "on") throw new Error("กรุณายืนยันความยินยอมของผู้ปกครองในการใช้ข้อมูล");
    const taken = await prisma.talentPlayer.findUnique({ where: { nationalId }, select: { id: true } });
    if (taken || (await prisma.systemUser.findUnique({ where: { email_role: { email: nationalId, role: "PLAYER" } } })))
      throw new Error("เลขบัตรนี้มีบัญชีนักกีฬาอยู่แล้ว — เข้าสู่ระบบด้วยเลขบัตรประชาชน รหัสผ่านคือวันเกิด");

    const user = await prisma.systemUser.create({
      data: {
        email: nationalId,
        role: "PLAYER",
        passwordHash: await hashPassword(dobPassword(data.dob)),
        talentPlayer: { create: { ...data, nationalId, gender, code: await nextPlayerCode() } },
      },
    });
    await createSession(user.id);
  } catch (e) {
    return fail(e);
  }
  redirect("/talent-id/me?welcome=1");
}

export async function updateMyProfile(fd: FormData): Promise<FormResult> {
  const { player } = await requirePlayer();
  if (!player) return { ok: false, error: "ไม่พบโปรไฟล์นักกีฬา" };
  try {
    const data = profile(fd);
    await prisma.talentPlayer.update({ where: { id: player.id }, data });
    await followDobPassword(player.userId, player.dob, data.dob);
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/talent-id/me", "layout");
  return { ok: true };
}

// สมัครอีเวนต์: เปิดรับสมัคร · เพศตรง · ปีเกิดอยู่ในรุ่น · ยังไม่เลยวันปิดรับ
export async function applyToEvent(fd: FormData): Promise<FormResult> {
  const me = await getPlayerUser();
  if (!me) redirect(`/talent-id/login?next=${encodeURIComponent(`/talent-id/events/${text(fd, "code")}`)}`);
  if (!me.player) return { ok: false, error: "ไม่พบโปรไฟล์นักกีฬา" };
  const ev = await prisma.talentEvent.findUnique({ where: { code: text(fd, "code") } });
  if (!ev || ev.status !== "OPEN" || ev.regMode !== "APPLY") return { ok: false, error: "อีเวนต์นี้ไม่ได้เปิดรับสมัคร" };
  if (ev.regCloseAt && ev.regCloseAt < new Date()) return { ok: false, error: "ปิดรับสมัครแล้ว" };
  if (ev.gender !== me.player.gender) return { ok: false, error: "อีเวนต์นี้รับสมัครนักกีฬาต่างเพศกับโปรไฟล์ของคุณ" };
  const by = me.player.birthYear;
  if ((ev.birthYearFrom && (!by || by < ev.birthYearFrom)) || (ev.birthYearTo && (!by || by > ev.birthYearTo))) return { ok: false, error: "ปีเกิดของคุณไม่อยู่ในรุ่นที่รับสมัคร" };
  await prisma.talentEntry.upsert({
    where: { eventId_playerId: { eventId: ev.id, playerId: me.player.id } },
    create: { eventId: ev.id, playerId: me.player.id, source: "APPLIED", status: "APPLIED" },
    update: {},
  });
  revalidatePath("/talent-id", "layout");
  return { ok: true };
}

export async function withdrawApplication(fd: FormData): Promise<FormResult> {
  const { player } = await requirePlayer();
  if (!player) return { ok: false, error: "ไม่พบโปรไฟล์นักกีฬา" };
  const entryId = int(fd, "entryId");
  if (!entryId) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  await prisma.talentEntry.deleteMany({ where: { id: entryId, playerId: player.id, status: "APPLIED" } });
  revalidatePath("/talent-id", "layout");
  return { ok: true };
}

// ตอบรับสิทธิ์/คำเชิญ: ยืนยัน หรือ สละสิทธิ์ (กดเปลี่ยนได้)
export async function respondEntry(fd: FormData): Promise<FormResult> {
  const { player } = await requirePlayer();
  if (!player) return { ok: false, error: "ไม่พบโปรไฟล์นักกีฬา" };
  const entryId = int(fd, "entryId");
  const answer = text(fd, "answer");
  if (!entryId || !["CONFIRMED", "DECLINED"].includes(answer)) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  const entry = await prisma.talentEntry.findFirst({ where: { id: entryId, playerId: player.id }, include: { event: { select: { regMode: true, status: true } } } });
  if (!entry || !resultVisible(entry.event)) return { ok: false, error: "ยังไม่ประกาศผล" };
  if (entry.event.status === "DONE") return { ok: false, error: "อีเวนต์นี้จบแล้ว" };
  // เปลี่ยนใจได้ตลอดจนกว่าอีเวนต์จะจบ (ยืนยัน ↔ สละสิทธิ์)
  const res = await prisma.talentEntry.updateMany({
    where: { id: entryId, playerId: player.id, status: { in: ["SELECTED", "CONFIRMED", "DECLINED"] } },
    data: { status: answer, respondedAt: new Date() },
  });
  if (!res.count) return { ok: false, error: "เปลี่ยนสถานะรายการนี้ไม่ได้" };
  revalidatePath("/talent-id", "layout");
  return { ok: true };
}
