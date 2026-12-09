import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

// ลายเซ็นบนใบประกาศ 3 ช่อง (ซ้าย → ขวา) — ค่าเริ่มต้นคือลายเซ็นเดิมที่ติดมากับระบบ (ไฟล์ใน src/assets/certificates)
// แอดมินเพิ่มลายเซ็นใหม่ได้ที่ /signatures (ตาราง certificate_signatures) — ใบที่ออกวันไหนใช้ลายเซ็นที่มีผลล่าสุดไม่เกินวันนั้น
// width/height/bottom = ขนาดที่จูนไว้สำหรับไฟล์เดิมแต่ละไฟล์ (ลายเซ็นใหม่ใช้กรอบมาตรฐาน SIG_BOX)
export const DEFAULT_SIGNATORIES = [
  { slot: 1, title: "President", name: "Mrs. Nualphan Lamsam", file: "sig-president.png", width: 80, height: 29, bottom: 178 },
  { slot: 2, title: "General Secretary", name: "Mr. Ekapol Polnavee", file: "sig-general-secretary.png", width: 44, height: 35, bottom: 172 },
  { slot: 3, title: "Technical Director", name: "Mr. Songyos Klinsrisuk", file: "sig-technical-director.png", width: 104, height: 19, bottom: 180 },
] as const;

export const SLOTS = [1, 2, 3] as const;
export const SLOT_LABEL: Record<number, string> = { 1: "ช่องซ้าย", 2: "ช่องกลาง", 3: "ช่องขวา" };

// กรอบลายเซ็นใหม่บน Diploma (pt) — รูปถูกตัดขอบว่างตั้งแต่ตอนบันทึก จึงย่อให้พอดีกรอบได้ตรงๆ
export const SIG_BOX = { width: 110, height: 34, bottom: 176 };

export type Signer = {
  slot: number;
  title: string;
  name: string;
  // key ใช้แคชรูปที่ฝังใน PDF แล้ว (ลายเซ็นเดียวกันในไฟล์ทั้งรุ่นฝังครั้งเดียว)
  key: string;
  png: Uint8Array;
  // ขนาดเฉพาะของไฟล์เดิม — null = ลายเซ็นใหม่ (ใช้ SIG_BOX)
  tuned: { width: number; height: number; bottom: number } | null;
};

const ASSET_DIR = path.join(process.cwd(), "src", "assets", "certificates");

function pngFromDataUrl(dataUrl: string) {
  const m = dataUrl.match(/^data:image\/png;base64,(.+)$/);
  return m ? new Uint8Array(Buffer.from(m[1], "base64")) : null;
}

// ลายเซ็นที่ใช้กับใบที่ออกในแต่ละวันที่ (ไม่มีวันที่ = วันนี้) — คืนค่าเป็นฟังก์ชันเลือกชุดลายเซ็นตามวันที่ ใช้ได้ทั้งใบเดียวและทั้งรุ่น
export async function signerPicker() {
  const [rows, defaults] = await Promise.all([
    prisma.certificateSignature.findMany({
      where: { imageData: { not: null } },
      orderBy: [{ effectiveFrom: "desc" }, { id: "desc" }],
      select: { id: true, slot: true, title: true, name: true, imageData: true, effectiveFrom: true },
    }),
    Promise.all(DEFAULT_SIGNATORIES.map((d) => readFile(path.join(ASSET_DIR, d.file)))),
  ]);
  return (date: Date | null): Signer[] => {
    const at = date ?? new Date();
    return DEFAULT_SIGNATORIES.map((d, i) => {
      const row = rows.find((r) => r.slot === d.slot && r.effectiveFrom <= at);
      const png = row?.imageData ? pngFromDataUrl(row.imageData) : null;
      if (row && png) return { slot: d.slot, title: row.title, name: row.name, key: `db-${row.id}`, png, tuned: null };
      return { slot: d.slot, title: d.title, name: d.name, key: `default-${d.slot}`, png: new Uint8Array(defaults[i]), tuned: { width: d.width, height: d.height, bottom: d.bottom } };
    });
  };
}

// ลายเซ็นที่ใช้อยู่วันนี้ของแต่ละช่อง (แสดงในหน้าจัดการ) — ไม่โหลดรูปไฟล์เดิม
export async function currentSigners(at = new Date()) {
  const rows = await prisma.certificateSignature.findMany({
    where: { imageData: { not: null }, effectiveFrom: { lte: at } },
    orderBy: [{ effectiveFrom: "desc" }, { id: "desc" }],
    select: { id: true, slot: true, title: true, name: true, nameTh: true, effectiveFrom: true },
  });
  return DEFAULT_SIGNATORIES.map((d) => {
    const row = rows.find((r) => r.slot === d.slot);
    return row ? { slot: d.slot, id: row.id, title: row.title, name: row.name, nameTh: row.nameTh, builtIn: false } : { slot: d.slot, id: null, title: d.title, name: d.name, nameTh: null, builtIn: true };
  });
}

// ตรวจรูปลายเซ็นที่ส่งมาจากหน้าเว็บ: ต้องเป็น PNG data URL ไม่เกิน 600KB (รูปถูกย่อ/ตัดขอบในเบราว์เซอร์แล้ว)
export function validSignatureDataUrl(value: string) {
  if (!value.startsWith("data:image/png;base64,")) throw new Error("รูปลายเซ็นไม่ถูกต้อง");
  if (value.length > 800_000) throw new Error("รูปลายเซ็นใหญ่เกินไป");
  const png = pngFromDataUrl(value);
  if (!png || png[0] !== 0x89 || png[1] !== 0x50) throw new Error("รูปลายเซ็นไม่ถูกต้อง");
  return value;
}
