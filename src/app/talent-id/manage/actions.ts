"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireArea } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveUploadedPhoto } from "@/lib/upload";
import type { FormResult } from "@/components/ui/ResultForm";
import { cleanSheet, isBlank } from "@/lib/talent-id/scout-sheet";
import { EVENT_FLOW, GRADES, cleanNationalId, isDayPosition, isGender, isNationalId, ON_LIST, isPosition, joinPositions, type EventStatus } from "@/lib/talent-id/constants";
import { GENDER_COOKIE, evaluatorFor, followDobPassword, nextEventCode, nextPlayerCode, splitTeams, syncPlayerLogin } from "@/lib/talent-id/data";

// การทำรายการของเจ้าหน้าที่ใน Talent ID (ทุกฟังก์ชันตรวจสิทธิ์แอดมิน/เจ้าหน้าที่ก่อน)

const text = (fd: FormData, k: string) =>
  String(fd.get(k) ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
const opt = (fd: FormData, k: string) => text(fd, k) || null;
const int = (fd: FormData, k: string) => {
  const v = text(fd, k);
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
};
// ปี พ.ศ. ที่กรอก → ค.ศ. (กรอก ค.ศ. มาก็รับได้)
const yearCE = (v: number | null) => (v == null ? null : v > 2400 ? v - 543 : v);
const fail = (e: unknown): FormResult => ({ ok: false, error: e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ" });
const touch = (eventId?: number) => {
  revalidatePath("/talent-id", "layout");
  if (eventId) revalidatePath(`/talent-id/manage/events/${eventId}`);
};

// ---------- สวิตช์ ชาย/หญิง ----------
export async function setAdminGender(g: string) {
  await requireArea("talent");
  if (!isGender(g)) return;
  (await cookies()).set(GENDER_COOKIE, g, { path: "/talent-id", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/talent-id/manage", "layout");
}

// ---------- อีเวนต์ ----------
export async function saveEvent(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  let id = int(fd, "id");
  try {
    const name = text(fd, "name");
    const gender = text(fd, "gender");
    const ageGroup = text(fd, "ageGroup");
    if (!name) throw new Error("กรุณากรอกชื่ออีเวนต์");
    if (!isGender(gender)) throw new Error("กรุณาเลือกเพศของอีเวนต์");
    if (!ageGroup) throw new Error("กรุณากรอกรุ่นอายุ เช่น U15");
    const from = yearCE(int(fd, "birthYearFrom"));
    const to = yearCE(int(fd, "birthYearTo"));
    if (from && to && from > to) throw new Error("ช่วงปีเกิดไม่ถูกต้อง (ปีเริ่มต้องไม่มากกว่าปีสุดท้าย)");
    const eventDate = text(fd, "eventDate");
    const regClose = text(fd, "regCloseAt");
    const data = {
      name,
      kind: ["TALENT_ID", "CAMP", "SPECIAL", "EXTERNAL"].includes(text(fd, "kind")) ? text(fd, "kind") : "TALENT_ID",
      gender,
      ageGroup,
      birthYearFrom: from,
      birthYearTo: to,
      eventDate: eventDate ? new Date(`${eventDate}T00:00:00Z`) : null,
      session: ["MORNING", "AFTERNOON", "FULL"].includes(text(fd, "session")) ? text(fd, "session") : "MORNING",
      venue: opt(fd, "venue"),
      regMode: text(fd, "regMode") === "INVITE" ? "INVITE" : "APPLY",
      regCloseAt: regClose ? new Date(`${regClose}T23:59:59+07:00`) : null,
      capacity: int(fd, "capacity"),
      description: opt(fd, "description"),
      teamCount: Math.max(1, Math.min(9, int(fd, "teamCount") ?? 4)),
    };
    if (id) {
      await prisma.talentEvent.update({ where: { id }, data });
      await audit(user.email, "TALENT_EVENT_UPDATE", { summary: `แก้ไขอีเวนต์ Talent ID: ${name}` });
    } else {
      const ev = await prisma.talentEvent.create({ data: { ...data, code: await nextEventCode(), status: text(fd, "openNow") === "on" ? "OPEN" : "DRAFT" } });
      id = ev.id;
      await audit(user.email, "TALENT_EVENT_CREATE", { summary: `สร้างอีเวนต์ Talent ID: ${name} (${ev.code})` });
    }
  } catch (e) {
    return fail(e);
  }
  touch(id ?? undefined);
  if (!text(fd, "id")) redirect(`/talent-id/manage/events/${id}`);
  return { ok: true };
}

export async function setEventStatus(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  const status = text(fd, "status") as EventStatus;
  if (!id || !EVENT_FLOW.includes(status)) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  const ev = await prisma.talentEvent.update({ where: { id }, data: { status } });
  await audit(user.email, "TALENT_EVENT_STATUS", { summary: `อีเวนต์ ${ev.code} → ${status}` });
  touch(id);
  return { ok: true };
}

export async function deleteEvent(fd: FormData) {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  if (!id) return;
  const ev = await prisma.talentEvent.delete({ where: { id } });
  await audit(user.email, "TALENT_EVENT_DELETE", { summary: `ลบอีเวนต์ Talent ID: ${ev.name} (${ev.code})` });
  touch();
  redirect("/talent-id/manage/events");
}

// ทำสำเนาอีเวนต์: รายละเอียดเดิมทั้งหมด (ไม่รวมรายชื่อ) เป็นฉบับร่างใหม่ · ติ๊ก copyScouts = ใช้สเกาต์ประจำอีเวนต์ชุดเดิม
export async function duplicateEvent(fd: FormData) {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  const src = id ? await prisma.talentEvent.findUnique({ where: { id }, include: { scouts: { select: { scoutId: true } } } }) : null;
  if (!src) return;
  const name = text(fd, "name") || `${src.name} (สำเนา)`;
  const date = text(fd, "eventDate");
  const copy = await prisma.talentEvent.create({
    data: {
      code: await nextEventCode(),
      name,
      kind: src.kind,
      gender: src.gender,
      ageGroup: src.ageGroup,
      birthYearFrom: src.birthYearFrom,
      birthYearTo: src.birthYearTo,
      eventDate: date ? new Date(`${date}T00:00:00Z`) : null,
      session: src.session,
      venue: src.venue,
      regMode: src.regMode,
      capacity: src.capacity,
      description: src.description,
      teamCount: src.teamCount,
      status: "DRAFT",
      ...(text(fd, "copyScouts") === "on" && src.scouts.length ? { scouts: { create: src.scouts.map((s) => ({ scoutId: s.scoutId })) } } : {}),
    },
  });
  await audit(user.email, "TALENT_EVENT_CREATE", { summary: `ทำสำเนาอีเวนต์ ${src.code} → ${copy.code}: ${name}` });
  touch(copy.id);
  redirect(`/talent-id/manage/events/${copy.id}/settings`);
}

// ---------- รายชื่อในอีเวนต์ ----------
// เปลี่ยนสถานะได้อิสระทุกทิศทาง: SELECT ได้สิทธิ์ · CONFIRM ยืนยันแล้ว · DECLINE สละสิทธิ์ · REJECT ไม่ผ่าน · RESET กลับเป็นสมัครแล้ว · REMOVE ลบออก
export async function updateEntries(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const eventId = int(fd, "eventId");
  const ids = fd
    .getAll("entry")
    .map(Number)
    .filter((n) => Number.isInteger(n));
  const action = text(fd, "action");
  if (!eventId || !ids.length) return { ok: false, error: "เลือกรายชื่อก่อน" };
  const where = { id: { in: ids }, eventId };
  if (action === "SELECT") await prisma.talentEntry.updateMany({ where: { ...where, status: { not: "SELECTED" } }, data: { status: "SELECTED", selectedAt: new Date(), respondedAt: null } });
  else if (action === "REJECT") await prisma.talentEntry.updateMany({ where, data: { status: "REJECTED", team: null, shirtNo: null, bib: null } });
  else if (action === "RESET") await prisma.talentEntry.updateMany({ where, data: { status: "APPLIED", selectedAt: null, respondedAt: null, team: null, shirtNo: null, bib: null } });
  else if (action === "CONFIRM") await prisma.talentEntry.updateMany({ where, data: { status: "CONFIRMED", selectedAt: new Date(), respondedAt: new Date() } });
  else if (action === "DECLINE") await prisma.talentEntry.updateMany({ where, data: { status: "DECLINED", respondedAt: new Date() } });
  else if (action === "REMOVE") await prisma.talentEntry.deleteMany({ where });
  else return { ok: false, error: "ไม่รู้จักคำสั่ง" };
  await audit(user.email, "TALENT_ENTRIES", { summary: `อีเวนต์ #${eventId}: ${action} ${ids.length} รายชื่อ` });
  touch(eventId);
  return { ok: true };
}

// เรียกตัว/เชิญนักกีฬาเข้าอีเวนต์ (ข้ามคนที่อยู่ในอีเวนต์แล้ว) → สถานะได้สิทธิ์ รอนักกีฬายืนยัน
export async function invitePlayers(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const eventId = int(fd, "eventId");
  const playerIds = fd
    .getAll("player")
    .map(Number)
    .filter((n) => Number.isInteger(n));
  if (!eventId || !playerIds.length) return { ok: false, error: "เลือกนักกีฬาก่อน" };
  const ev = await prisma.talentEvent.findUnique({ where: { id: eventId } });
  if (!ev) return { ok: false, error: "ไม่พบอีเวนต์" };
  const players = await prisma.talentPlayer.findMany({ where: { id: { in: playerIds }, gender: ev.gender }, select: { id: true } });
  const res = await prisma.talentEntry.createMany({
    data: players.map((p) => ({ eventId, playerId: p.id, source: "INVITED", status: "SELECTED", selectedAt: new Date() })),
    skipDuplicates: true,
  });
  await audit(user.email, "TALENT_INVITE", { summary: `เรียกตัว ${res.count} คน เข้าอีเวนต์ ${ev.code}` });
  touch(eventId);
  return { ok: true };
}

// เรียกเข้าแคมป์จากผลคัดเลือก: นักกีฬาที่ติดดาว "น่าจับตามอง" หรือได้เกรดตามที่กำหนด ในอีเวนต์ที่เลือก
export async function callUpFromEvents(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const eventId = int(fd, "eventId");
  const sources = fd
    .getAll("source")
    .map(Number)
    .filter((n) => Number.isInteger(n));
  const minGrade = text(fd, "minGrade");
  const watchOnly = text(fd, "watch") === "on";
  if (!eventId || !sources.length) return { ok: false, error: "เลือกอีเวนต์ต้นทางก่อน" };
  const ev = await prisma.talentEvent.findUnique({ where: { id: eventId } });
  if (!ev) return { ok: false, error: "ไม่พบอีเวนต์" };
  const okGrades = GRADES.slice(0, GRADES.indexOf((minGrade || "D") as (typeof GRADES)[number]) + 1);
  const evals = await prisma.talentEvaluation.findMany({
    where: { entry: { eventId: { in: sources }, player: { gender: ev.gender } }, OR: [{ watch: true }, ...(watchOnly ? [] : [{ grade: { in: [...okGrades] } }])] },
    select: { entry: { select: { playerId: true } } },
  });
  const playerIds = [...new Set(evals.map((e) => e.entry.playerId))];
  if (!playerIds.length) return { ok: false, error: "ไม่พบนักกีฬาตามเงื่อนไข" };
  const res = await prisma.talentEntry.createMany({
    data: playerIds.map((playerId) => ({ eventId, playerId, source: "INVITED", status: "SELECTED", selectedAt: new Date() })),
    skipDuplicates: true,
  });
  await audit(user.email, "TALENT_CALLUP", { summary: `เรียกเข้า ${ev.code} จากผลคัดเลือก ${res.count} คน` });
  touch(eventId);
  return { ok: true };
}

// ---------- จัดทีม ----------
export async function autoTeams(fd: FormData): Promise<FormResult> {
  await requireArea("talent");
  const eventId = int(fd, "eventId");
  const teamCount = Math.max(1, Math.min(9, int(fd, "teamCount") ?? 4));
  if (!eventId) return { ok: false, error: "ไม่พบอีเวนต์" };
  const entries = await prisma.talentEntry.findMany({ where: { eventId, status: { in: ON_LIST } }, select: { id: true, player: { select: { position: true, position2: true } } } });
  if (!entries.length) return { ok: false, error: "ยังไม่มีผู้มีสิทธิ์ในอีเวนต์นี้" };
  const plan = splitTeams(
    entries.map((e) => ({ id: e.id, position: e.player.position, position2: e.player.position2 })),
    teamCount,
  );
  await prisma.$transaction([
    prisma.talentEvent.update({ where: { id: eventId }, data: { teamCount } }),
    prisma.talentEntry.updateMany({ where: { eventId }, data: { bib: null } }),
    ...plan.map((p) => prisma.talentEntry.update({ where: { id: p.id }, data: { team: p.team, shirtNo: p.shirtNo, bib: p.bib, dayPosition: p.dayPosition } })),
  ]);
  touch(eventId);
  return { ok: true };
}

export async function saveTeams(fd: FormData): Promise<FormResult> {
  await requireArea("talent");
  const eventId = int(fd, "eventId");
  if (!eventId) return { ok: false, error: "ไม่พบอีเวนต์" };
  const ids = fd.getAll("entry").map(Number);
  const rows = ids.map((id) => {
    const team = int(fd, `team_${id}`);
    const shirtNo = int(fd, `shirt_${id}`);
    const pos = text(fd, `pos_${id}`);
    return { id, team, shirtNo, dayPosition: isDayPosition(pos) ? pos : null, bib: team && shirtNo ? team * 100 + shirtNo : null };
  });
  for (const r of rows) if (r.shirtNo != null && (r.shirtNo < 1 || r.shirtNo > 99)) return { ok: false, error: "เบอร์เสื้อต้องอยู่ระหว่าง 1–99" };
  const bibs = rows.map((r) => r.bib).filter(Boolean);
  const dup = bibs.find((b, i) => bibs.indexOf(b) !== i);
  if (dup) return { ok: false, error: `เบอร์ซ้ำในทีมเดียวกัน (เลข ${String(dup).padStart(3, "0")})` };
  await prisma.$transaction([
    prisma.talentEntry.updateMany({ where: { eventId }, data: { bib: null } }),
    ...rows.map((r) => prisma.talentEntry.updateMany({ where: { id: r.id, eventId }, data: { team: r.team, shirtNo: r.shirtNo, bib: r.bib, dayPosition: r.dayPosition } })),
  ]);
  touch(eventId);
  return { ok: true };
}

// ---------- ลงทะเบียนหน้างาน ----------
export type CheckInResult =
  | { ok: false; error: string }
  | {
      ok: true;
      already: boolean;
      walkIn: boolean;
      status: string | null;
      entryId: number | null;
      code: string;
      name: string;
      bib: string | null;
      team: number | null;
      shirtNo: number | null;
      position: string | null;
      birthYear: number | null;
      club: string | null;
      photoUrl: string | null;
    };

// ค้นจาก QR (รหัสสุ่ม) · Player ID (TID-xxxxx) · เลข 3 หลัก → บันทึกการมาถึง (สถานะใดก็ได้ → ยืนยันแล้ว)
// ไม่มีชื่อในอีเวนต์แต่มีในฐานข้อมูล (เพศตรงกัน) → ลงทะเบียนหน้างาน (walk-in) เพิ่มเข้าอีเวนต์ได้เลย
export async function checkIn(eventId: number, query: string, confirm: boolean): Promise<CheckInResult> {
  await requireArea("talent");
  const q = query.trim();
  if (!q) return { ok: false, error: "กรุณาสแกนหรือพิมพ์รหัส" };
  const code = q.toUpperCase();
  const bib = /^\d{1,3}$/.test(q) ? Number(q) : null;
  const entry = await prisma.talentEntry.findFirst({
    where: {
      eventId,
      OR: [{ player: { qrToken: q } }, { player: { code } }, ...(bib ? [{ bib }] : [])],
    },
    include: { player: true },
  });
  if (!entry) {
    const [p, ev] = await Promise.all([
      prisma.talentPlayer.findFirst({ where: { OR: [{ qrToken: q }, { code }] } }),
      prisma.talentEvent.findUnique({ where: { id: eventId }, select: { gender: true } }),
    ]);
    if (!p) return { ok: false, error: "ไม่พบนักกีฬา — เพิ่มนักกีฬาใหม่ได้ที่เมนูฐานข้อมูลนักกีฬา" };
    if (ev && p.gender !== ev.gender) return { ok: false, error: `${p.code} อยู่ในฐานข้อมูลอีกเพศ ลงทะเบียนในอีเวนต์นี้ไม่ได้` };
    let entryId: number | null = null;
    if (confirm) {
      const created = await prisma.talentEntry.create({
        data: { eventId, playerId: p.id, source: "WALKIN", status: "CONFIRMED", selectedAt: new Date(), respondedAt: new Date(), checkedInAt: new Date() },
      });
      entryId = created.id;
      touch(eventId);
    }
    return {
      ok: true,
      already: false,
      walkIn: true,
      status: null,
      entryId,
      code: p.code,
      name: `${p.firstName} ${p.lastName}`,
      bib: null,
      team: null,
      shirtNo: null,
      position: p.position,
      birthYear: p.birthYear,
      club: p.club,
      photoUrl: p.photoUrl,
    };
  }
  const already = !!entry.checkedInAt;
  if (confirm && !already)
    await prisma.talentEntry.update({ where: { id: entry.id }, data: { checkedInAt: new Date(), status: "CONFIRMED", ...(entry.selectedAt ? {} : { selectedAt: new Date() }) } });
  if (confirm) touch(eventId);
  const p = entry.player;
  return {
    ok: true,
    already,
    walkIn: false,
    status: entry.status,
    entryId: entry.id,
    code: p.code,
    name: `${p.firstName} ${p.lastName}`,
    bib: entry.bib ? String(entry.bib).padStart(3, "0") : null,
    team: entry.team,
    shirtNo: entry.shirtNo,
    position: entry.dayPosition ?? p.position,
    birthYear: p.birthYear,
    club: p.club,
    photoUrl: p.photoUrl,
  };
}

export async function undoCheckIn(fd: FormData): Promise<FormResult> {
  await requireArea("talent");
  const id = int(fd, "entryId");
  const eventId = int(fd, "eventId");
  if (!id || !eventId) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  await prisma.talentEntry.updateMany({ where: { id, eventId }, data: { checkedInAt: null } });
  touch(eventId);
  return { ok: true };
}

// กดบันทึกการมาถึงจากรายชื่อ (เผื่อสแกน QR ไม่ได้ / ไม่มีบัตร) — เหมือนสแกน: มาถึง → ยืนยันแล้ว
export async function markArrived(fd: FormData): Promise<FormResult> {
  await requireArea("talent");
  const id = int(fd, "entryId");
  const eventId = int(fd, "eventId");
  if (!id || !eventId) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  const entry = await prisma.talentEntry.findFirst({ where: { id, eventId }, select: { selectedAt: true, checkedInAt: true } });
  if (!entry) return { ok: false, error: "ไม่พบรายชื่อ" };
  if (!entry.checkedInAt) await prisma.talentEntry.update({ where: { id }, data: { checkedInAt: new Date(), status: "CONFIRMED", ...(entry.selectedAt ? {} : { selectedAt: new Date() }) } });
  touch(eventId);
  return { ok: true };
}

// ---------- ประเมิน (ข้อมูลภายใน) ----------
// แอดมิน/เจ้าหน้าที่ประเมินได้ทุกอีเวนต์ · สเกาต์ประเมินได้เฉพาะอีเวนต์ที่ได้รับมอบหมาย
// ใบประเมินส่งมาทั้งใบทุกครั้ง (บันทึกอัตโนมัติ) · ล้างทุกช่อง = ลบผลประเมิน ไม่ให้นับว่าประเมินแล้ว
export async function saveEvaluation(entryId: number, raw: unknown): Promise<FormResult> {
  if (!Number.isInteger(entryId)) return { ok: false, error: "ไม่พบรายชื่อ" };
  const entry = await prisma.talentEntry.findUnique({ where: { id: entryId }, select: { eventId: true } });
  if (!entry) return { ok: false, error: "ไม่พบรายชื่อ" };
  const user = await evaluatorFor(entry.eventId);
  if (!user) return { ok: false, error: "ไม่มีสิทธิ์ประเมินอีเวนต์นี้" };
  const sheet = cleanSheet(raw);
  const key = { entryId, scoutId: user.id };
  if (isBlank(sheet)) await prisma.talentEvaluation.deleteMany({ where: key });
  else {
    const { grade, watch, note, ...attributes } = sheet;
    const data = { grade, watch, note: note || null, attributes };
    await prisma.talentEvaluation.upsert({ where: { entryId_scoutId: key }, create: { ...key, ...data }, update: data });
  }
  // ข้อมูลลับ: หน้าสาธารณะ/หน้าของนักกีฬาไม่เปลี่ยน จึงล้างเฉพาะหน้าของสเกาต์และเจ้าหน้าที่
  revalidatePath("/talent-id/scout", "layout");
  revalidatePath("/talent-id/manage", "layout");
  return { ok: true };
}

// ---------- สเกาต์ ----------
// เจ้าหน้าที่สร้างบัญชีสเกาต์ (บัญชีแยก เข้าที่ /talent-id/scout/login) แล้วเลือกอีเวนต์ให้
export async function createScout(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  try {
    const name = text(fd, "name");
    const email = text(fd, "email").toLowerCase();
    const password = String(fd.get("password") ?? "");
    if (!name) throw new Error("กรุณากรอกชื่อสเกาต์");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");
    if (password.length < 8) throw new Error("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");
    if (await prisma.systemUser.findUnique({ where: { email_role: { email, role: "SCOUT" } } })) throw new Error("อีเมลนี้มีบัญชีสเกาต์อยู่แล้ว");
    const events = fd
      .getAll("event")
      .map(Number)
      .filter((n) => Number.isInteger(n));
    await prisma.systemUser.create({
      data: {
        email,
        role: "SCOUT",
        passwordHash: await hashPassword(password),
        talentScout: { create: { name, phone: opt(fd, "phone"), events: { create: events.map((eventId) => ({ eventId })) } } },
      },
    });
    await audit(user.email, "TALENT_SCOUT_CREATE", { summary: `สร้างบัญชีสเกาต์ ${name} (${email})` });
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/talent-id/manage", "layout");
  return { ok: true };
}

// แก้ชื่อ/เบอร์ · ตั้งรหัสผ่านใหม่ (ไม่กรอก = คงเดิม) · ระงับ/เปิดบัญชี · อีเวนต์ที่รับผิดชอบ
export async function updateScout(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  const scout = id ? await prisma.talentScout.findUnique({ where: { id } }) : null;
  if (!scout) return { ok: false, error: "ไม่พบสเกาต์" };
  const password = String(fd.get("password") ?? "");
  if (password && password.length < 8) return { ok: false, error: "รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร" };
  const events = fd
    .getAll("event")
    .map(Number)
    .filter((n) => Number.isInteger(n));
  await prisma.$transaction([
    prisma.talentScout.update({ where: { id: scout.id }, data: { name: text(fd, "name") || scout.name, phone: opt(fd, "phone") } }),
    prisma.systemUser.update({ where: { id: scout.userId }, data: { isActive: text(fd, "active") === "on", ...(password ? { passwordHash: await hashPassword(password) } : {}) } }),
    ...(password ? [prisma.session.deleteMany({ where: { userId: scout.userId } })] : []),
    prisma.talentEventScout.deleteMany({ where: { scoutId: scout.id } }),
    prisma.talentEventScout.createMany({ data: events.map((eventId) => ({ eventId, scoutId: scout.id })), skipDuplicates: true }),
  ]);
  await audit(user.email, "TALENT_SCOUT_UPDATE", { summary: `แก้ไขสเกาต์ ${scout.name}${password ? " (ตั้งรหัสผ่านใหม่)" : ""}` });
  revalidatePath("/talent-id/manage", "layout");
  return { ok: true };
}

export async function deleteScout(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  const scout = id ? await prisma.talentScout.findUnique({ where: { id } }) : null;
  if (!scout) return { ok: false, error: "ไม่พบสเกาต์" };
  // ลบบัญชี = ผลประเมินที่สเกาต์คนนี้บันทึกไว้ถูกลบด้วย → ให้ระงับบัญชีแทนถ้ายังต้องการเก็บผลประเมิน
  await prisma.systemUser.delete({ where: { id: scout.userId } });
  await audit(user.email, "TALENT_SCOUT_DELETE", { summary: `ลบบัญชีสเกาต์ ${scout.name}` });
  revalidatePath("/talent-id/manage", "layout");
  return { ok: true };
}

// สเกาต์ประจำอีเวนต์ (จากหน้าอีเวนต์)
export async function setEventScouts(fd: FormData): Promise<FormResult> {
  await requireArea("talent");
  const eventId = int(fd, "eventId");
  if (!eventId) return { ok: false, error: "ไม่พบอีเวนต์" };
  const scouts = fd
    .getAll("scout")
    .map(Number)
    .filter((n) => Number.isInteger(n));
  await prisma.$transaction([
    prisma.talentEventScout.deleteMany({ where: { eventId } }),
    prisma.talentEventScout.createMany({ data: scouts.map((scoutId) => ({ eventId, scoutId })), skipDuplicates: true }),
  ]);
  touch(eventId);
  return { ok: true };
}

// ---------- ฐานข้อมูลนักกีฬา ----------
function playerData(fd: FormData) {
  const firstName = text(fd, "firstName");
  const lastName = text(fd, "lastName");
  const gender = text(fd, "gender");
  if (!firstName || !lastName) throw new Error("กรุณากรอกชื่อและนามสกุล");
  if (!isGender(gender)) throw new Error("กรุณาเลือกเพศ");
  const dob = text(fd, "dob");
  const dobDate = dob ? new Date(`${dob}T00:00:00Z`) : null;
  const pos = text(fd, "position");
  const foot = text(fd, "foot");
  const nationalId = cleanNationalId(fd.get("nationalId"));
  if (nationalId && !isNationalId(nationalId)) throw new Error("เลขบัตรประชาชนไม่ถูกต้อง (13 หลัก)");
  const email = text(fd, "email").toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");
  return {
    firstName,
    lastName,
    gender,
    nationalId: nationalId || null,
    email: email || null,
    lineId: opt(fd, "lineId"),
    nickname: opt(fd, "nickname"),
    nameEn: opt(fd, "nameEn"),
    dob: dobDate,
    birthYear: dobDate ? dobDate.getUTCFullYear() : yearCE(int(fd, "birthYear")),
    position: isPosition(pos) ? pos : null,
    position2: joinPositions(fd.getAll("position2").map(String), pos),
    foot: ["R", "L", "B"].includes(foot) ? foot : null,
    heightCm: int(fd, "heightCm"),
    weightKg: int(fd, "weightKg"),
    club: opt(fd, "club"),
    school: opt(fd, "school"),
    province: opt(fd, "province"),
    phone: opt(fd, "phone"),
    guardianName: opt(fd, "guardianName"),
    guardianPhone: opt(fd, "guardianPhone"),
  };
}

// บันทึกนักกีฬา + ให้บัญชีเข้าสู่ระบบตรงกับข้อมูล (มีเลขบัตร + วันเกิด → มีบัญชี · วันเกิดเปลี่ยน → รหัสผ่านเปลี่ยนตามถ้ายังเป็นวันเกิดเดิม)
export async function savePlayer(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  let code = "";
  let login = "";
  try {
    const data = playerData(fd);
    if (data.nationalId) {
      const other = await prisma.talentPlayer.findUnique({ where: { nationalId: data.nationalId }, select: { id: true, code: true } });
      if (other && other.id !== id) throw new Error(`เลขบัตรนี้เป็นของนักกีฬา ${other.code} อยู่แล้ว`);
    }
    if (id) {
      const before = await prisma.talentPlayer.findUnique({ where: { id }, select: { dob: true, userId: true } });
      const p = await prisma.talentPlayer.update({ where: { id }, data });
      code = p.code;
      await followDobPassword(before?.userId ?? null, before?.dob ?? null, p.dob);
      login = await syncPlayerLogin(p.id);
      await audit(user.email, "TALENT_PLAYER_UPDATE", { summary: `แก้ไขนักกีฬา ${p.code} ${p.firstName} ${p.lastName}` });
    } else {
      const p = await prisma.talentPlayer.create({ data: { ...data, photoUrl: await saveUploadedPhoto(fd.get("photo") as File | null), code: await nextPlayerCode() } });
      code = p.code;
      await syncPlayerLogin(p.id);
      await audit(user.email, "TALENT_PLAYER_CREATE", { summary: `เพิ่มนักกีฬา ${p.code} ${p.firstName} ${p.lastName}` });
    }
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/talent-id/manage", "layout");
  if (!id) redirect(`/talent-id/manage/players/${code}`);
  return { ok: true, message: login && login !== "บันทึกแล้ว" ? `บันทึกแล้ว · ${login}` : undefined };
}

// ตั้งรหัสผ่านนักกีฬากลับเป็นวันเกิด (ลืมรหัส) — ถ้ายังไม่มีบัญชีแต่มีเลขบัตร + วันเกิด จะสร้างบัญชีให้
export async function resetPlayerPassword(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const id = int(fd, "id");
  if (!id) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  const msg = await syncPlayerLogin(id, { resetPassword: true });
  const ok = msg.startsWith("ตั้งรหัสผ่าน") || msg.startsWith("สร้างบัญชี");
  if (ok) await audit(user.email, "TALENT_PLAYER_PASSWORD", { summary: `ตั้งรหัสผ่านนักกีฬา #${id} เป็นวันเกิด` });
  revalidatePath("/talent-id/manage", "layout");
  return ok ? { ok: true, message: msg } : { ok: false, error: msg };
}
