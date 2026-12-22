"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { thaiDate } from "@/lib/license/renewal";
import { validSignatureDataUrl } from "@/lib/license/signatures";

export type FormResult = { ok: true } | { ok: false; error: string };
const fail = (e: unknown): FormResult => ({ ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });

// ลิงก์ให้เจ้าของลายเซ็นเซ็นเองบนมือถือ ใช้ได้ 7 วัน ครั้งเดียว
const LINK_DAYS = 7;

function revalidate() {
  revalidatePath("/signatures");
  revalidatePath("/course-sessions", "layout");
}

// เพิ่มลายเซ็น: ใส่ชื่อ/ตำแหน่งว่าเป็นลายเซ็นของใคร แล้วเลือกวิธีใส่ลายเซ็น
// method = draw (เซ็นบนจอนี้) · upload (อัปโหลดรูป) → imageData ต้องมี · link = สร้างลิงก์ให้เจ้าของเซ็นเอง (ยังไม่มีรูป)
export async function createSignature(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const slot = Number(fd.get("slot"));
    if (![1, 2, 3].includes(slot)) throw new Error("กรุณาเลือกช่องลายเซ็น");
    const title = String(fd.get("title") ?? "").trim();
    const name = String(fd.get("name") ?? "").trim();
    const nameTh = String(fd.get("nameTh") ?? "").trim() || null;
    if (!title) throw new Error("กรุณากรอกตำแหน่งที่พิมพ์บนใบประกาศ");
    if (!name) throw new Error("กรุณากรอกชื่อเจ้าของลายเซ็น (ภาษาอังกฤษ ตามที่พิมพ์บนใบประกาศ)");
    if (/[฀-๿]/.test(title + name)) throw new Error("ชื่อและตำแหน่งบนใบประกาศต้องเป็นภาษาอังกฤษ (ใบประกาศ AFC เป็นภาษาอังกฤษ)");
    const effectiveFrom = thaiDate(String(fd.get("effectiveFrom") ?? ""));
    if (!effectiveFrom) throw new Error("กรุณาระบุวันที่เริ่มใช้ลายเซ็นนี้");
    const method = String(fd.get("method") ?? "");
    const raw = String(fd.get("imageData") ?? "");

    let imageData: string | null = null;
    let signToken: string | null = null;
    if (method === "link") {
      signToken = crypto.randomBytes(24).toString("base64url");
    } else {
      if (!raw) throw new Error("ยังไม่ได้เซ็นหรืออัปโหลดลายเซ็น");
      imageData = validSignatureDataUrl(raw);
    }
    await prisma.certificateSignature.create({
      data: {
        slot,
        title,
        name,
        nameTh,
        effectiveFrom,
        imageData,
        signedAt: imageData ? new Date() : null,
        signedVia: imageData ? (method === "upload" ? "UPLOAD" : "DRAW") : null,
        signToken,
        signTokenExpiresAt: signToken ? new Date(Date.now() + LINK_DAYS * 86_400_000) : null,
        createdBy: admin.email,
      },
    });
    await audit(admin.email, "SIGNATURE_CREATE", { summary: `เพิ่มลายเซ็น ${name} (${title}) ช่อง ${slot}${signToken ? " — ส่งลิงก์ให้เซ็นเอง" : ""}` });
  } catch (e) {
    return fail(e);
  }
  revalidate();
  return { ok: true };
}

// สร้างลิงก์ใหม่ให้เจ้าของเซ็นเอง (ลิงก์เดิมหมดอายุ / ต้องการเซ็นใหม่) — ลายเซ็นเดิมยังใช้อยู่จนกว่าจะเซ็นใหม่ผ่านลิงก์
export async function renewSignLink(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    const row = await prisma.certificateSignature.update({
      where: { id },
      data: { signToken: crypto.randomBytes(24).toString("base64url"), signTokenExpiresAt: new Date(Date.now() + LINK_DAYS * 86_400_000) },
    });
    await audit(admin.email, "SIGNATURE_UPDATE", { summary: `สร้างลิงก์ให้ ${row.name} เซ็นลายเซ็น` });
  } catch (e) {
    return fail(e);
  }
  revalidate();
  return { ok: true };
}

export async function cancelSignLink(fd: FormData): Promise<FormResult> {
  await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    await prisma.certificateSignature.update({ where: { id }, data: { signToken: null, signTokenExpiresAt: null } });
  } catch (e) {
    return fail(e);
  }
  revalidate();
  return { ok: true };
}

// แก้วันที่เริ่มใช้ / ชื่อ / ตำแหน่ง
export async function updateSignature(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    const title = String(fd.get("title") ?? "").trim();
    const name = String(fd.get("name") ?? "").trim();
    if (!title || !name) throw new Error("กรุณากรอกชื่อและตำแหน่ง");
    if (/[฀-๿]/.test(title + name)) throw new Error("ชื่อและตำแหน่งบนใบประกาศต้องเป็นภาษาอังกฤษ");
    const effectiveFrom = thaiDate(String(fd.get("effectiveFrom") ?? ""));
    if (!effectiveFrom) throw new Error("กรุณาระบุวันที่เริ่มใช้");
    const row = await prisma.certificateSignature.update({
      where: { id },
      data: { title, name, nameTh: String(fd.get("nameTh") ?? "").trim() || null, effectiveFrom },
    });
    await audit(admin.email, "SIGNATURE_UPDATE", { summary: `แก้ไขลายเซ็น ${row.name} (${row.title})` });
  } catch (e) {
    return fail(e);
  }
  revalidate();
  return { ok: true };
}

export async function deleteSignature(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    const row = await prisma.certificateSignature.delete({ where: { id } });
    await audit(admin.email, "SIGNATURE_DELETE", { summary: `ลบลายเซ็น ${row.name} (${row.title}) ช่อง ${row.slot}` });
  } catch (e) {
    return fail(e);
  }
  revalidate();
  return { ok: true };
}

// เจ้าของลายเซ็นเซ็นเองผ่านลิงก์ (ไม่ต้องล็อกอิน — รหัสสุ่มในลิงก์คือสิทธิ์) · ใช้ได้ครั้งเดียว
export async function signViaLink(fd: FormData): Promise<FormResult> {
  const token = String(fd.get("token") ?? "");
  try {
    const row = token ? await prisma.certificateSignature.findUnique({ where: { signToken: token } }) : null;
    if (!row || !row.signTokenExpiresAt || row.signTokenExpiresAt < new Date()) throw new Error("ลิงก์นี้หมดอายุหรือถูกใช้ไปแล้ว — ขอลิงก์ใหม่จากเจ้าหน้าที่");
    const imageData = validSignatureDataUrl(String(fd.get("imageData") ?? ""));
    if (fd.get("confirm") !== "on") throw new Error("กรุณาติ๊กยืนยันว่าเป็นลายเซ็นของท่าน");
    await prisma.certificateSignature.update({
      where: { id: row.id },
      data: { imageData, signedAt: new Date(), signedVia: "LINK", signToken: null, signTokenExpiresAt: null },
    });
    await audit(`sign-link:${row.name}`, "SIGNATURE_UPDATE", { summary: `${row.name} เซ็นลายเซ็นผ่านลิงก์ (ช่อง ${row.slot})` });
  } catch (e) {
    return fail(e);
  }
  // ไม่เรียก revalidatePath: จะทำให้หน้า /sign/[token] เรนเดอร์ใหม่ทันที แต่ลิงก์ถูกใช้ไปแล้ว → กลายเป็นหน้า "ไม่พบ" แทนข้อความบันทึกสำเร็จ
  // (หน้าหลังบ้านที่แสดงลายเซ็นอ่านข้อมูลใหม่ทุกครั้งอยู่แล้ว)
  return { ok: true };
}
