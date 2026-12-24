"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { requireArea } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveUploadedPhoto } from "@/lib/upload";
import { followDobPassword, syncPlayerLogin } from "@/lib/talent-id/data";
import { fieldDef, isPlayerField, parsePlayerField, type FieldValue, type PlayerField } from "@/lib/talent-id/player-fields";
import { deletePlayers, gridRow, markDistinct, mergePlayers, parseSource, saveSource, sourceColumn, type GridRow } from "@/lib/talent-id/players";

// การแก้ไขในตารางฐานข้อมูลนักกีฬา (เจ้าหน้าที่เท่านั้น)
// แก้ทีละช่อง: ไม่โหลดทั้งหน้าใหม่ (ตารางอัปเดตแถวนั้นเอง) · รวม/ลบ/แก้หลายคน: revalidatePath → ตารางโหลดข้อมูลใหม่

type CellResult = { ok: true; row: GridRow; message?: string } | { ok: false; error: string };
type BulkResult = { ok: true; message: string } | { ok: false; error: string };
const fail = (e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ" });
const cleanIds = (ids: unknown) => (Array.isArray(ids) ? [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))] : []);

// ค่าใหม่ของช่องหนึ่ง → ข้อมูลที่บันทึก (วันเกิดเปลี่ยน = ปีเกิดเปลี่ยนตาม · มีวันเกิดแล้วแก้ปีเกิดตรงๆ ไม่ได้)
async function changeFor(id: number, field: PlayerField, value: FieldValue) {
  const before = await prisma.talentPlayer.findUnique({ where: { id }, select: { code: true, firstName: true, lastName: true, dob: true, userId: true } });
  if (!before) throw new Error("ไม่พบนักกีฬา (อาจถูกลบหรือรวมไปแล้ว) — โหลดหน้าใหม่");
  if (field === "birthYear" && before.dob) {
    const y = before.dob.getUTCFullYear();
    if (value !== y) throw new Error("นักกีฬาคนนี้มีวันเกิดแล้ว — แก้ที่ช่องวันเกิดแทน ปีเกิดจะเปลี่ยนตาม");
  }
  if (field === "nationalId" && value) {
    const other = await prisma.talentPlayer.findUnique({ where: { nationalId: String(value) }, select: { id: true, code: true } });
    if (other && other.id !== id) throw new Error(`เลขบัตรนี้เป็นของนักกีฬา ${other.code} อยู่แล้ว — ถ้าเป็นคนเดียวกัน ให้เลือกทั้งสองแถวแล้วกด "รวมเป็นคนเดียว"`);
  }
  const data: Record<string, FieldValue> = { [field]: value };
  if (field === "dob") data.birthYear = value instanceof Date ? value.getUTCFullYear() : null;
  if (field === "dob" && !value) delete data.birthYear; // ลบวันเกิด → ปีเกิดเดิมยังอยู่
  return { before, data };
}

export async function updatePlayerField(id: number, field: string, raw: string): Promise<CellResult> {
  const user = await requireArea("talent");
  try {
    const src = field.startsWith("src.") ? sourceColumn(field.slice(4)) : undefined;
    if (Number.isInteger(id) && src) {
      const parsed = parseSource(src, raw);
      if (!parsed.ok) throw new Error(parsed.error);
      if (!(await saveSource([id], src.key, parsed.value))) throw new Error("ไม่พบนักกีฬา (อาจถูกลบหรือรวมไปแล้ว) — โหลดหน้าใหม่");
      const row = await gridRow(id);
      if (!row) throw new Error("ไม่พบนักกีฬา");
      await audit(user.email, "TALENT_PLAYER_UPDATE", { summary: `แก้ไขนักกีฬา ${row.code} ${row.firstName} ${row.lastName}: ${src.label}` });
      return { ok: true, row };
    }
    if (!Number.isInteger(id) || !isPlayerField(field)) throw new Error("ข้อมูลไม่ถูกต้อง");
    const parsed = parsePlayerField(field, raw);
    if (!parsed.ok) throw new Error(parsed.error);
    const { before, data } = await changeFor(id, field, parsed.value);
    const p = await prisma.talentPlayer.update({ where: { id }, data: data as Prisma.TalentPlayerUpdateInput });
    let message: string | undefined;
    if (field === "dob") await followDobPassword(before.userId, before.dob, p.dob);
    if (field === "nationalId" || field === "dob") {
      const login = await syncPlayerLogin(id);
      if (login !== "บันทึกแล้ว") message = login;
    }
    await audit(user.email, "TALENT_PLAYER_UPDATE", { summary: `แก้ไขนักกีฬา ${p.code} ${p.firstName} ${p.lastName}: ${fieldDef(field).label}` });
    const row = await gridRow(id);
    if (!row) throw new Error("ไม่พบนักกีฬา");
    return { ok: true, row, message };
  } catch (e) {
    return fail(e);
  }
}

// รูปนักกีฬา: มีไฟล์ = ใส่/เปลี่ยนรูป · ไม่มีไฟล์ = เอารูปออก
export async function setPlayerPhoto(fd: FormData): Promise<CellResult> {
  const user = await requireArea("talent");
  try {
    const id = Number(fd.get("id"));
    const before = Number.isInteger(id) ? await gridRow(id) : null;
    if (!before) throw new Error("ไม่พบนักกีฬา (อาจถูกลบหรือรวมไปแล้ว) — โหลดหน้าใหม่");
    const file = fd.get("photo");
    const photoUrl = file instanceof File ? await saveUploadedPhoto(file) : null;
    if (file && !photoUrl) throw new Error("ไฟล์รูปว่างเปล่า — เลือกรูปใหม่");
    await prisma.talentPlayer.update({ where: { id }, data: { photoUrl } });
    await audit(user.email, "TALENT_PLAYER_UPDATE", { summary: `${photoUrl ? (before.photo ? "เปลี่ยนรูป" : "ใส่รูป") : "เอารูปออก"}นักกีฬา ${before.code} ${before.firstName} ${before.lastName}` });
    return { ok: true, row: { ...before, photo: photoUrl } };
  } catch (e) {
    return fail(e);
  }
}

// ตั้งค่าช่องเดียวกันให้หลายคนพร้อมกัน (ตำแหน่ง สโมสร โรงเรียน จังหวัด เพศ ฯลฯ — ช่องที่ไม่ซ้ำกันรายคนเท่านั้น)
export async function bulkUpdatePlayers(ids: number[], field: string, raw: string): Promise<BulkResult> {
  const user = await requireArea("talent");
  try {
    const list = cleanIds(ids);
    const src = field.startsWith("src.") ? sourceColumn(field.slice(4)) : undefined;
    if (list.length && src) {
      const parsed = parseSource(src, raw);
      if (!parsed.ok) throw new Error(parsed.error);
      const count = await saveSource(list, src.key, parsed.value);
      await audit(user.email, "TALENT_PLAYER_UPDATE", { summary: `แก้ไขนักกีฬาพร้อมกัน ${count} คน: ${src.label}` });
      revalidatePath("/talent-id/manage", "layout");
      return { ok: true, message: `แก้${src.label}ของ ${count} คนแล้ว` };
    }
    if (!list.length || !isPlayerField(field) || !("bulk" in fieldDef(field))) throw new Error("ข้อมูลไม่ถูกต้อง");
    const parsed = parsePlayerField(field, raw);
    if (!parsed.ok) throw new Error(parsed.error);
    const res = await prisma.talentPlayer.updateMany({ where: { id: { in: list } }, data: { [field]: parsed.value } });
    await audit(user.email, "TALENT_PLAYER_UPDATE", { summary: `แก้ไขนักกีฬาพร้อมกัน ${res.count} คน: ${fieldDef(field).label}` });
    revalidatePath("/talent-id/manage", "layout");
    return { ok: true, message: `แก้${fieldDef(field).label}ของ ${res.count} คนแล้ว` };
  } catch (e) {
    return fail(e);
  }
}

export async function mergePlayerRows(keepId: number, dropIds: number[]): Promise<BulkResult> {
  const user = await requireArea("talent");
  try {
    const { keep, drops } = await mergePlayers(Number(keepId), cleanIds(dropIds));
    await audit(user.email, "TALENT_PLAYER_MERGE", {
      summary: `รวมนักกีฬา ${drops.map((d) => d.code).join(", ")} เข้ากับ ${keep.code} ${keep.firstName} ${keep.lastName}`,
      details: { keep: keep.code, merged: drops.map((d) => d.code) },
    });
    revalidatePath("/talent-id/manage", "layout");
    return { ok: true, message: `รวม ${drops.length + 1} แถวเป็น ${keep.code} แล้ว` };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePlayerRows(ids: number[]): Promise<BulkResult> {
  const user = await requireArea("talent");
  try {
    const list = cleanIds(ids);
    if (!list.length) throw new Error("ยังไม่ได้เลือกนักกีฬา");
    const rows = await deletePlayers(list);
    await audit(user.email, "TALENT_PLAYER_DELETE", {
      summary: `ลบนักกีฬา ${rows.length} คน: ${rows
        .slice(0, 10)
        .map((r) => `${r.code} ${r.firstName} ${r.lastName}`)
        .join(", ")}${rows.length > 10 ? " …" : ""}`,
      details: { codes: rows.map((r) => r.code) },
    });
    revalidatePath("/talent-id/manage", "layout");
    return { ok: true, message: `ลบนักกีฬา ${rows.length} คนแล้ว` };
  } catch (e) {
    return fail(e);
  }
}

// ลบจากหน้าแฟ้มนักกีฬา → กลับไปหน้าฐานข้อมูล
export async function deleteOnePlayer(id: number): Promise<BulkResult> {
  const res = await deletePlayerRows([id]);
  if (!res.ok) return res;
  redirect("/talent-id/manage/players");
}

export async function markNotDuplicate(ids: number[]): Promise<BulkResult> {
  await requireArea("talent");
  try {
    const list = cleanIds(ids);
    if (list.length < 2) throw new Error("ข้อมูลไม่ถูกต้อง");
    await markDistinct(list);
    revalidatePath("/talent-id/manage", "layout");
    return { ok: true, message: "บันทึกแล้วว่าไม่ใช่คนเดียวกัน" };
  } catch (e) {
    return fail(e);
  }
}
