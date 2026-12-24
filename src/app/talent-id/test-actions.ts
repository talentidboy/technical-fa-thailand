"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireArea } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveUploadedPhoto } from "@/lib/upload";
import { requirePlayer } from "@/lib/talent-id/data";
import { validAnswers } from "@/lib/talent-id/mental";
import { readPhysical, type PhysicalInput } from "@/lib/talent-id/physical";

// เครื่องมือทดสอบของนักกีฬา: สมรรถภาพร่างกาย · ความกดดัน — และรูปที่นักกีฬาอัปโหลดเอง
type Saved = { ok: true; id: number } | { ok: false; error: string };
type Done = { ok: true } | { ok: false; error: string };
const fail = (e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ" });
const NO_PLAYER = { ok: false as const, error: "ไม่พบโปรไฟล์นักกีฬา" };

async function createPhysical(playerId: number, raw: PhysicalInput, recordedBy: string | null) {
  const { values, errors, filled } = readPhysical(raw ?? {});
  const bad = Object.values(errors)[0];
  if (bad) throw new Error(bad);
  if (!filled) throw new Error("ใส่ผลทดสอบอย่างน้อย 1 รายการ");
  // น้ำหนัก/ส่วนสูงล่าสุดไปอยู่ในโปรไฟล์ด้วย ไม่ต้องแก้สองที่
  const [row] = await prisma.$transaction([
    prisma.talentPhysicalTest.create({ data: { ...values, playerId, recordedBy }, select: { id: true } }),
    prisma.talentPlayer.update({ where: { id: playerId }, data: { heightCm: Math.round(values.heightCm), weightKg: Math.round(values.weightKg) } }),
  ]);
  revalidatePath("/talent-id", "layout");
  return row.id;
}

export async function saveMyPhysical(raw: PhysicalInput): Promise<Saved> {
  const { player } = await requirePlayer();
  if (!player) return NO_PLAYER;
  try {
    return { ok: true, id: await createPhysical(player.id, raw, null) };
  } catch (e) {
    return fail(e);
  }
}

export async function savePlayerPhysical(playerId: number, raw: PhysicalInput): Promise<Saved> {
  const user = await requireArea("talent");
  try {
    const p = Number.isInteger(playerId) ? await prisma.talentPlayer.findUnique({ where: { id: playerId }, select: { id: true, code: true, firstName: true, lastName: true } }) : null;
    if (!p) throw new Error("ไม่พบนักกีฬา (อาจถูกลบหรือรวมไปแล้ว)");
    const id = await createPhysical(p.id, raw, user.email);
    await audit(user.email, "TALENT_TEST_CREATE", { summary: `ผลทดสอบร่างกาย · ${p.code} ${p.firstName} ${p.lastName}` });
    return { ok: true, id };
  } catch (e) {
    return fail(e);
  }
}

export async function saveMyMental(answers: number[]): Promise<Saved> {
  const { player } = await requirePlayer();
  if (!player) return NO_PLAYER;
  if (!validAnswers(answers)) return { ok: false, error: "ยังตอบไม่ครบทุกข้อ" };
  try {
    const row = await prisma.talentMentalTest.create({ data: { playerId: player.id, answers }, select: { id: true } });
    revalidatePath("/talent-id", "layout");
    return { ok: true, id: row.id };
  } catch (e) {
    return fail(e);
  }
}

// นักกีฬาลบได้เฉพาะผลร่างกายที่ตัวเองกรอก (กรอกผิด) — ผลที่เจ้าหน้าที่วัดลบเองไม่ได้
export async function deleteMyPhysical(id: number): Promise<Done> {
  const { player } = await requirePlayer();
  if (!player || !Number.isInteger(id)) return NO_PLAYER;
  const res = await prisma.talentPhysicalTest.deleteMany({ where: { id, playerId: player.id, recordedBy: null } });
  if (!res.count) return { ok: false, error: "ลบรายการนี้ไม่ได้" };
  revalidatePath("/talent-id", "layout");
  return { ok: true };
}

export async function deletePlayerTest(kind: "physical" | "mental", id: number): Promise<Done> {
  const user = await requireArea("talent");
  try {
    if (!Number.isInteger(id)) throw new Error("ข้อมูลไม่ถูกต้อง");
    const select = { player: { select: { code: true, firstName: true, lastName: true } } };
    const row = kind === "physical" ? await prisma.talentPhysicalTest.delete({ where: { id }, select }) : await prisma.talentMentalTest.delete({ where: { id }, select });
    await audit(user.email, "TALENT_TEST_DELETE", { summary: `ลบผลทดสอบ${kind === "physical" ? "ร่างกาย" : "ความกดดัน"} · ${row.player.code} ${row.player.firstName} ${row.player.lastName}` });
    revalidatePath("/talent-id", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// รูปของตัวเอง: ใส่ / เปลี่ยน (ส่ง photo) · เอาออก (ไม่ส่ง)
export async function setMyPhoto(fd: FormData): Promise<Done> {
  const { player } = await requirePlayer();
  if (!player) return NO_PLAYER;
  try {
    const file = fd.get("photo");
    const photoUrl = file instanceof File ? await saveUploadedPhoto(file) : null;
    if (file && !photoUrl) throw new Error("ไฟล์รูปว่างเปล่า เลือกรูปใหม่");
    await prisma.talentPlayer.update({ where: { id: player.id }, data: { photoUrl } });
    revalidatePath("/talent-id", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
