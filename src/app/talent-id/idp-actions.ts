"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { requireArea } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { FormResult } from "@/components/ui/ResultForm";
import { requirePlayer } from "@/lib/talent-id/data";
import { IDP_FIELDS, cleanIdp, currentSeason, idpText, type IdpData } from "@/lib/talent-id/idp";

// บันทึก IDP: นักกีฬาบันทึกส่วนของตัวเอง (ทีละขั้น / ส่งให้โค้ช) · เจ้าหน้าที่บันทึกทุกช่อง ตรวจแล้ว / เปิดให้แก้อีกครั้ง / ลบ

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const fail = (e: unknown): FormResult => ({ ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });

// ค่าจากฟอร์ม → { ช่อง: ค่า } เฉพาะช่องที่ส่งมา (ช่องเลือกหลายค่าใช้ getAll — มี input ว่างซ่อนไว้ให้ล้างค่าได้)
function formValues(fd: FormData) {
  const out: Record<string, unknown> = {};
  for (const f of IDP_FIELDS) {
    if (!fd.has(f.key)) continue;
    out[f.key] = f.type === "multi" ? fd.getAll(f.key).map(String).filter(Boolean) : fd.get(f.key);
  }
  return out;
}

const REQUIRED_TO_SUBMIT = [
  ["goal_short", "เป้าหมายระยะสั้น"],
  ["strength1", "จุดแข็งอย่างน้อย 1 ข้อ"],
  ["improve1", "จุดที่ต้องพัฒนาอย่างน้อย 1 ข้อ"],
] as const;

export async function savePlayerIdp(fd: FormData): Promise<FormResult> {
  const { player } = await requirePlayer();
  if (!player) return { ok: false, error: "ไม่พบโปรไฟล์นักกีฬา" };
  const season = currentSeason();
  const submit = text(fd, "intent") === "submit";
  try {
    const existing = await prisma.talentIdp.findUnique({ where: { playerId_season: { playerId: player.id, season } } });
    if (existing?.status === "REVIEWED") return { ok: false, error: "โค้ชตรวจแผนนี้แล้ว แก้ไขเองไม่ได้ — ติดต่อเจ้าหน้าที่ถ้าต้องการแก้" };
    const data: IdpData = { ...((existing?.data ?? {}) as IdpData), ...cleanIdp(formValues(fd), (f) => f.who === "player") };
    if (submit) {
      const missing: string[] = REQUIRED_TO_SUBMIT.filter(([k]) => !idpText(data, k).trim()).map(([, l]) => l);
      if (missing.length) return { ok: false, error: `ยังส่งไม่ได้ — กรอก ${missing.join(" · ")}` };
    }
    const status = submit ? "SUBMITTED" : (existing?.status ?? "DRAFT");
    const json = data as Prisma.InputJsonValue;
    await prisma.talentIdp.upsert({
      where: { playerId_season: { playerId: player.id, season } },
      create: { playerId: player.id, season, status, data: json, submittedAt: submit ? new Date() : null },
      update: { status, data: json, ...(submit ? { submittedAt: new Date() } : {}) },
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/talent-id/me", "layout");
  revalidatePath("/talent-id/manage/idp", "layout");
  return { ok: true, message: submit ? "ส่งให้โค้ชแล้ว — ยังแก้ไขได้จนกว่าโค้ชจะตรวจ" : "บันทึกแล้ว" };
}

// intent: save บันทึก · review บันทึกและทำเครื่องหมายตรวจแล้ว · reopen เปิดให้นักกีฬาแก้อีกครั้ง
export async function saveStaffIdp(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const code = text(fd, "code");
  const season = Number(text(fd, "season"));
  const intent = text(fd, "intent");
  if (!Number.isInteger(season)) return { ok: false, error: "ไม่พบปีของแผน" };
  const player = await prisma.talentPlayer.findUnique({ where: { code }, select: { id: true, code: true, firstName: true, lastName: true } });
  if (!player) return { ok: false, error: "ไม่พบนักกีฬา" };
  let status = "DRAFT";
  try {
    const existing = await prisma.talentIdp.findUnique({ where: { playerId_season: { playerId: player.id, season } } });
    const data: IdpData = { ...((existing?.data ?? {}) as IdpData), ...cleanIdp(formValues(fd), () => true) };
    status = intent === "review" ? "REVIEWED" : intent === "reopen" ? "SUBMITTED" : (existing?.status ?? "DRAFT");
    const json = data as Prisma.InputJsonValue;
    const review = intent === "review" ? { reviewedAt: new Date(), reviewedBy: user.email } : intent === "reopen" ? { reviewedAt: null, reviewedBy: null } : {};
    await prisma.talentIdp.upsert({
      where: { playerId_season: { playerId: player.id, season } },
      create: { playerId: player.id, season, status, data: json, ...review },
      update: { status, data: json, ...review },
    });
  } catch (e) {
    return fail(e);
  }
  await audit(user.email, "TALENT_IDP_UPDATE", { summary: `IDP ${season} · ${player.code} ${player.firstName} ${player.lastName}${intent === "review" ? " · ตรวจแล้ว" : intent === "reopen" ? " · เปิดให้แก้อีกครั้ง" : ""}`, details: { status } });
  revalidatePath("/talent-id/manage/idp", "layout");
  revalidatePath("/talent-id/me", "layout");
  return { ok: true, message: intent === "review" ? "บันทึกและทำเครื่องหมายตรวจแล้ว" : intent === "reopen" ? "เปิดให้นักกีฬาแก้ไขได้อีกครั้ง" : "บันทึกแล้ว" };
}

export async function deleteIdp(fd: FormData) {
  const user = await requireArea("talent");
  const id = Number(text(fd, "id"));
  const row = Number.isInteger(id) ? await prisma.talentIdp.findUnique({ where: { id }, include: { player: { select: { code: true, firstName: true, lastName: true } } } }) : null;
  if (row) {
    await prisma.talentIdp.delete({ where: { id } });
    await audit(user.email, "TALENT_IDP_DELETE", { summary: `ลบ IDP ${row.season} · ${row.player.code} ${row.player.firstName} ${row.player.lastName}` });
    revalidatePath("/talent-id/manage/idp", "layout");
    revalidatePath("/talent-id/me", "layout");
  }
  redirect(`/talent-id/manage/idp?season=${row?.season ?? ""}`);
}

// ลบ IDP หลายคนจากหน้ารวม (ปีเดียวกัน · เลือกด้วย Player ID) — คนที่ยังไม่มี IDP ข้ามไป
export async function deleteIdps(fd: FormData): Promise<FormResult> {
  const user = await requireArea("talent");
  const season = Number(text(fd, "season"));
  const codes = [...new Set(fd.getAll("p").map(String).filter((c) => /^TID-\d+$/.test(c)))];
  if (!Number.isInteger(season) || !codes.length) return { ok: false, error: "ยังไม่ได้เลือกนักกีฬา" };
  const rows = await prisma.talentIdp.findMany({ where: { season, player: { code: { in: codes } } }, select: { id: true, player: { select: { code: true, firstName: true, lastName: true } } } });
  if (!rows.length) return { ok: false, error: "คนที่เลือกยังไม่มี IDP ปีนี้ — ไม่มีอะไรให้ลบ" };
  await prisma.talentIdp.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
  await audit(user.email, "TALENT_IDP_DELETE", {
    summary: `ลบ IDP ${season} · ${rows.length} คน`,
    details: { codes: rows.map((r) => `${r.player.code} ${r.player.firstName} ${r.player.lastName}`) },
  });
  revalidatePath("/talent-id/manage/idp", "layout");
  revalidatePath("/talent-id/me", "layout");
  return { ok: true, message: `ลบ IDP ปี ${season} แล้ว ${rows.length} คน` };
}
