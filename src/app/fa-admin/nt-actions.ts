"use server";

import { revalidatePath, updateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireFaUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { safeImage } from "@/lib/fa-cms/fields";
import { baseTeam } from "@/lib/fa-cms/defaults";
import { FA_TAG } from "@/lib/fa-cms/store";
import { isPos, teamGender, thaiPeriod, type NtPhoto } from "@/lib/fa-cms/nt";

// งานบันทึกของ "ฐานข้อมูลนักฟุตบอล + รอบเรียกตัว" ทีมชาติไทย — ทุกงานตรวจสิทธิ์ (ADMIN / FA_STAFF) ก่อน
// บันทึกแล้วล้างแคชแท็ก "fa" → หน้าทีมชาติบนเว็บแสดงรายชื่อใหม่ทันที

type Res<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

function refresh() {
  updateTag(FA_TAG);
  revalidatePath("/", "layout");
}

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const opt = (v: unknown, max = 200) => text(v, max) || null;
const isoDate = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);
const int = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 && n < 10000 ? n : null;
};

// ---------- นักฟุตบอล ----------

export type PlayerInput = {
  id?: number;
  name: string;
  nameEn: string | null;
  gender: "M" | "F";
  pos: string | null;
  dob: string | null;
  club: string | null;
  caps: number | null;
  goals: number | null;
  photo: { src: string; size?: [number, number] | null; cut?: boolean } | null;
};

export type PlayerRow = {
  id: number;
  name: string;
  nameEn: string | null;
  gender: string;
  pos: string | null;
  dob: string | null;
  club: string | null;
  caps: number | null;
  goals: number | null;
  photo: string | null;
  cut: boolean;
};

function cleanPlayer(input: PlayerInput, old: Prisma.JsonValue | null) {
  const name = text(input.name);
  if (!name) return fail("กรอกชื่อนักฟุตบอล");
  const src = input.photo ? safeImage(input.photo.src) : null;
  const prev = old && typeof old === "object" && !Array.isArray(old) ? (old as NtPhoto) : null;
  // รูปเดิมไม่เปลี่ยน → คงข้อมูลรูปเดิมทั้งหมด (เครดิต ขนาด ภาพตัดพื้นหลัง) · รูปใหม่ = ขนาด/พื้นโปร่งใสจากเบราว์เซอร์
  const size = input.photo?.size && input.photo.size.length === 2 && input.photo.size.every((n) => Number.isFinite(n) && n > 0) ? input.photo.size : null;
  const photo: NtPhoto | null = !src ? null : prev?.src === src ? prev : { src, credit: null, ...(input.photo?.cut ? { cut: true } : {}), ...(size ? { size } : {}) };
  return {
    ok: true as const,
    data: {
      name,
      nameEn: opt(input.nameEn),
      gender: input.gender === "F" ? "F" : "M",
      pos: isPos(input.pos) ? input.pos : null,
      dob: isoDate(input.dob) ? new Date(`${input.dob}T00:00:00Z`) : null,
      club: opt(input.club),
      caps: int(input.caps),
      goals: int(input.goals),
      photo: (photo ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  };
}

const toRow = (p: { id: number; name: string; nameEn: string | null; gender: string; pos: string | null; dob: Date | null; club: string | null; caps: number | null; goals: number | null; photo: Prisma.JsonValue | null }): PlayerRow => {
  const ph = p.photo && typeof p.photo === "object" && !Array.isArray(p.photo) ? (p.photo as NtPhoto) : null;
  return { id: p.id, name: p.name, nameEn: p.nameEn, gender: p.gender, pos: p.pos, dob: p.dob ? p.dob.toISOString().slice(0, 10) : null, club: p.club, caps: p.caps, goals: p.goals, photo: ph?.src ?? null, cut: !!ph?.cut };
};

export async function saveNtPlayer(input: PlayerInput): Promise<Res<{ player: PlayerRow }>> {
  const user = await requireFaUser();
  const old = input.id ? await prisma.ntPlayer.findUnique({ where: { id: input.id }, select: { photo: true } }) : null;
  if (input.id && !old) return fail("ไม่พบนักฟุตบอลคนนี้ (อาจถูกลบไปแล้ว)");
  const c = cleanPlayer(input, old?.photo ?? null);
  if (!c.ok) return c;
  // ไม่มีรูป = ล้างช่อง JSON (Prisma ใช้ DbNull)
  const data = { ...c.data, photo: c.data.photo ?? Prisma.DbNull, updatedBy: user.email };
  const saved = input.id ? await prisma.ntPlayer.update({ where: { id: input.id }, data }) : await prisma.ntPlayer.create({ data });
  await audit(user.email, "FA_NT_PLAYER", { summary: `${input.id ? "แก้ไข" : "เพิ่ม"}ข้อมูลนักฟุตบอล ${saved.name}`, details: { playerId: saved.id } });
  refresh();
  return { ok: true, player: toRow(saved) };
}

export async function deleteNtPlayer(id: number): Promise<Res> {
  const user = await requireFaUser();
  const p = await prisma.ntPlayer.findUnique({ where: { id }, select: { name: true, _count: { select: { callups: true } } } });
  if (!p) return fail("ไม่พบนักฟุตบอลคนนี้");
  await prisma.ntPlayer.delete({ where: { id } });
  await audit(user.email, "FA_NT_PLAYER", { summary: `ลบนักฟุตบอล ${p.name}${p._count.callups ? ` (ออกจาก ${p._count.callups} รอบเรียกตัว)` : ""}`, details: { playerId: id } });
  refresh();
  return { ok: true };
}

// ---------- รอบเรียกตัว ----------

export type CallupInput = { title: string; startsOn: string; endsOn: string | null; venue: string | null };

function cleanCallup(input: CallupInput) {
  const title = text(input.title, 300);
  const startsOn = isoDate(input.startsOn);
  const endsOn = isoDate(input.endsOn);
  if (!title) return fail("กรอกชื่อรายการ/ภารกิจ");
  if (!startsOn) return fail("เลือกวันที่เริ่ม");
  if (endsOn && endsOn < startsOn) return fail("วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม");
  return {
    ok: true as const,
    data: { title, startsOn: new Date(`${startsOn}T00:00:00Z`), endsOn: endsOn ? new Date(`${endsOn}T00:00:00Z`) : null, period: thaiPeriod(startsOn, endsOn), venue: opt(input.venue, 300) },
  };
}

// สร้างรอบใหม่ · copyLatest = เริ่มจากรายชื่อรอบล่าสุดของทีม (แล้วค่อยเพิ่ม/เอาออก)
export async function createNtCallup(team: string, input: CallupInput, copyLatest: boolean): Promise<Res<{ id: number }>> {
  const user = await requireFaUser();
  const t = baseTeam(team);
  if (!t) return fail("ไม่พบทีมนี้");
  const c = cleanCallup(input);
  if (!c.ok) return c;
  const latest = copyLatest ? await prisma.ntCallup.findFirst({ where: { team }, orderBy: [{ startsOn: "desc" }, { id: "desc" }], include: { players: { include: { player: { select: { club: true } } } } } }) : null;
  const created = await prisma.ntCallup.create({
    data: {
      team,
      ...c.data,
      updatedBy: user.email,
      ...(latest ? { players: { create: latest.players.map((e) => ({ playerId: e.playerId, sort: e.sort, no: e.no, captain: e.captain, club: e.player.club ?? e.club })) } } : {}),
    },
  });
  await audit(user.email, "FA_NT_CALLUP", { summary: `สร้างรอบเรียกตัว ${t.short}: ${created.title}`, details: { callupId: created.id, team } });
  refresh();
  return { ok: true, id: created.id };
}

export async function updateNtCallup(id: number, input: CallupInput): Promise<Res> {
  const user = await requireFaUser();
  const c = cleanCallup(input);
  if (!c.ok) return c;
  const r = await prisma.ntCallup.update({ where: { id }, data: { ...c.data, updatedBy: user.email } }).catch(() => null);
  if (!r) return fail("ไม่พบรอบนี้");
  await audit(user.email, "FA_NT_CALLUP", { summary: `แก้ไขรอบเรียกตัว: ${r.title}`, details: { callupId: id } });
  refresh();
  return { ok: true };
}

export async function deleteNtCallup(id: number): Promise<Res<{ team: string }>> {
  const user = await requireFaUser();
  const r = await prisma.ntCallup.findUnique({ where: { id }, select: { team: true, title: true } });
  if (!r) return fail("ไม่พบรอบนี้");
  await prisma.ntCallup.delete({ where: { id } });
  await audit(user.email, "FA_NT_CALLUP", { summary: `ลบรอบเรียกตัว: ${r.title}`, details: { callupId: id, team: r.team } });
  refresh();
  return { ok: true, team: r.team };
}

// เพิ่มนักฟุตบอลที่มีในฐานข้อมูลเข้ารอบ (ต่อท้ายรายชื่อ · สโมสร = สโมสรปัจจุบันของนักฟุตบอล)
async function addEntry(callupId: number, playerId: number, email: string) {
  const [r, p, last] = await Promise.all([
    prisma.ntCallup.findUnique({ where: { id: callupId }, select: { title: true, team: true } }),
    prisma.ntPlayer.findUnique({ where: { id: playerId }, select: { name: true, club: true } }),
    prisma.ntCallupPlayer.findFirst({ where: { callupId }, orderBy: { sort: "desc" }, select: { sort: true } }),
  ]);
  if (!r || !p) return fail("ไม่พบรอบหรือนักฟุตบอล");
  await prisma.ntCallupPlayer.upsert({
    where: { callupId_playerId: { callupId, playerId } },
    create: { callupId, playerId, sort: (last?.sort ?? -1) + 1, club: p.club },
    update: {},
  });
  await prisma.ntCallup.update({ where: { id: callupId }, data: { updatedBy: email } });
  await audit(email, "FA_NT_CALLUP", { summary: `เพิ่ม ${p.name} เข้ารอบ ${r.title}`, details: { callupId, playerId } });
  refresh();
  return { ok: true as const };
}

export async function addToNtCallup(callupId: number, playerId: number): Promise<Res> {
  const user = await requireFaUser();
  return addEntry(callupId, playerId, user.email);
}

// นักฟุตบอลที่ยังไม่มีในฐานข้อมูล: สร้างข้อมูลใหม่แล้วเพิ่มเข้ารอบในคราวเดียว
export async function addNewPlayerToNtCallup(callupId: number, input: PlayerInput): Promise<Res<{ player: PlayerRow }>> {
  const user = await requireFaUser();
  const r = await prisma.ntCallup.findUnique({ where: { id: callupId }, select: { team: true } });
  const t = r && baseTeam(r.team);
  if (!t) return fail("ไม่พบรอบนี้");
  const res = await saveNtPlayer({ ...input, id: undefined, gender: teamGender(t.group) });
  if (!res.ok) return res;
  const add = await addEntry(callupId, res.player.id, user.email);
  return add.ok ? res : add;
}

export async function removeFromNtCallup(callupId: number, playerId: number): Promise<Res> {
  const user = await requireFaUser();
  const e = await prisma.ntCallupPlayer.findUnique({ where: { callupId_playerId: { callupId, playerId } }, include: { player: { select: { name: true } }, callup: { select: { title: true } } } });
  if (!e) return { ok: true };
  await prisma.ntCallupPlayer.delete({ where: { callupId_playerId: { callupId, playerId } } });
  await prisma.ntCallup.update({ where: { id: callupId }, data: { updatedBy: user.email } });
  await audit(user.email, "FA_NT_CALLUP", { summary: `เอา ${e.player.name} ออกจากรอบ ${e.callup.title}`, details: { callupId, playerId } });
  refresh();
  return { ok: true };
}

// เบอร์เสื้อ / กัปตัน ของนักฟุตบอลในรอบ (แสดงบนรายชื่อชุดปัจจุบัน)
export async function setNtCallupEntry(callupId: number, playerId: number, patch: { no?: string | null; captain?: string | null }): Promise<Res> {
  const user = await requireFaUser();
  const data: { no?: string | null; captain?: string | null } = {};
  if ("no" in patch) data.no = opt(patch.no, 4);
  if ("captain" in patch) data.captain = patch.captain === "captain" || patch.captain === "vice" ? patch.captain : null;
  // กัปตัน/รองกัปตันมีได้รอบละคน — ตั้งคนใหม่แล้วคนเดิมถูกยกเลิก
  if (data.captain) await prisma.ntCallupPlayer.updateMany({ where: { callupId, captain: data.captain, NOT: { playerId } }, data: { captain: null } });
  const ok = await prisma.ntCallupPlayer.update({ where: { callupId_playerId: { callupId, playerId } }, data }).catch(() => null);
  if (!ok) return fail("ไม่พบนักฟุตบอลคนนี้ในรอบ");
  await prisma.ntCallup.update({ where: { id: callupId }, data: { updatedBy: user.email } });
  refresh();
  return { ok: true };
}
