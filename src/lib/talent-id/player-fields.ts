import { FEET, GENDERS, POSITIONS, cleanNationalId, joinPositions, isNationalId } from "./constants";

// ช่องของนักกีฬาที่เจ้าหน้าที่แก้ได้ในตารางฐานข้อมูล (ใช้ทั้งฝั่งหน้าจอและฝั่งเซิร์ฟเวอร์ — ไฟล์นี้ไม่แตะฐานข้อมูล)
// ค่าที่พิมพ์/วางมาเป็นข้อความเสมอ → parsePlayerField แปลงและตรวจ (รับ พ.ศ./ค.ศ. · รับคำไทย เช่น "กองหลัง" "ขวา")

export type FieldKind = "text" | "number" | "date" | "year" | "select" | "multi" | "email" | "nid";
type FieldDef = { label: string; kind: FieldKind; required?: boolean; options?: Record<string, string>; min?: number; max?: number; bulk?: boolean };

export const PLAYER_FIELDS = {
  firstName: { label: "ชื่อ", kind: "text", required: true },
  lastName: { label: "นามสกุล", kind: "text", required: true },
  nickname: { label: "ชื่อเล่น", kind: "text" },
  nameEn: { label: "ชื่อภาษาอังกฤษ", kind: "text" },
  gender: { label: "เพศ", kind: "select", options: GENDERS, required: true, bulk: true },
  dob: { label: "วันเกิด", kind: "date" },
  birthYear: { label: "ปีเกิด", kind: "year" },
  position: { label: "ตำแหน่งหลัก", kind: "select", options: POSITIONS, bulk: true },
  position2: { label: "ตำแหน่งรอง", kind: "multi", options: POSITIONS, bulk: true },
  foot: { label: "เท้าถนัด", kind: "select", options: FEET, bulk: true },
  heightCm: { label: "ส่วนสูง (ซม.)", kind: "number", min: 90, max: 230 },
  weightKg: { label: "น้ำหนัก (กก.)", kind: "number", min: 15, max: 150 },
  club: { label: "สโมสร / อะคาเดมี", kind: "text", bulk: true },
  school: { label: "โรงเรียน", kind: "text", bulk: true },
  province: { label: "จังหวัด", kind: "text", bulk: true },
  phone: { label: "เบอร์โทรนักกีฬา", kind: "text" },
  guardianName: { label: "ชื่อผู้ปกครอง", kind: "text" },
  guardianPhone: { label: "เบอร์ผู้ปกครอง", kind: "text" },
  email: { label: "อีเมล", kind: "email" },
  lineId: { label: "ไอดีไลน์", kind: "text" },
  nationalId: { label: "เลขบัตรประชาชน", kind: "nid" },
} satisfies Record<string, FieldDef>;

export type PlayerField = keyof typeof PLAYER_FIELDS;
export const isPlayerField = (f: string): f is PlayerField => Object.hasOwn(PLAYER_FIELDS, f);
export const fieldDef = (f: PlayerField): FieldDef => PLAYER_FIELDS[f];

export type FieldValue = string | number | Date | null;

// วันที่: 2010-06-06 · 06/06/2010 · 6/6/2553 · 06062553 · 6-6-53 (ปี 2 หลัก = พ.ศ.) → Date (UTC เที่ยงคืน) หรือ null ถ้าอ่านไม่ได้
export function parseThaiDate(raw: string): Date | null {
  const s = raw.trim();
  let y: number, m: number, d: number;
  let iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else {
    iso = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{2}|\d{4})$/.exec(s) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(s);
    if (!iso) return null;
    [d, m, y] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    if (y < 100) y += 2500;
  }
  if (y > 2400) y -= 543;
  if (y < 1950 || y > 2100) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
}

// หาตัวเลือกจากรหัส ชื่อเต็ม หรือชื่อไทย/อังกฤษฝั่งใดฝั่งหนึ่งของ "ไทย / English" (ไม่มีตรงเป๊ะ → ขึ้นต้นเหมือนกัน)
function findOption(opts: Record<string, string>, raw: string) {
  const s = raw.trim().toLowerCase();
  const names = (k: string) => [k, opts[k], ...opts[k].split(" / ")].map((x) => x.toLowerCase());
  const keys = Object.keys(opts);
  return keys.find((k) => names(k).includes(s)) ?? (s.length >= 2 ? keys.find((k) => names(k).some((n) => n.startsWith(s))) : undefined);
}

// ข้อความที่ผู้ใช้พิมพ์ → ค่าที่เก็บ (ตรวจแล้ว) · ข้อความว่าง = ลบค่า (ยกเว้นช่องบังคับ)
export function parsePlayerField(field: PlayerField, raw: string): { ok: true; value: FieldValue } | { ok: false; error: string } {
  const def = fieldDef(field);
  const s = String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return def.required ? { ok: false, error: `${def.label}ต้องไม่ว่าง` } : { ok: true, value: null };
  switch (def.kind) {
    case "text":
      return s.length > 200 ? { ok: false, error: `${def.label}ยาวเกินไป` } : { ok: true, value: s };
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? { ok: true, value: s.toLowerCase() } : { ok: false, error: "อีเมลไม่ถูกต้อง" };
    case "nid": {
      const n = cleanNationalId(s);
      return isNationalId(n) ? { ok: true, value: n } : { ok: false, error: "เลขบัตรประชาชนไม่ถูกต้อง (13 หลัก ตรวจเลขท้ายแล้วไม่ตรง)" };
    }
    case "number": {
      const n = Number(s.replace(/[^\d.]/g, ""));
      if (!Number.isFinite(n) || n < (def.min ?? 0) || n > (def.max ?? 1e9)) return { ok: false, error: `${def.label}ต้องอยู่ระหว่าง ${def.min}–${def.max}` };
      return { ok: true, value: Math.round(n) };
    }
    case "year": {
      let n = Number(s.replace(/\D/g, ""));
      if (n > 2400) n -= 543;
      return n >= 1950 && n <= 2100 ? { ok: true, value: n } : { ok: false, error: "ปีเกิดไม่ถูกต้อง (พิมพ์ พ.ศ. เช่น 2554)" };
    }
    case "date": {
      const d = parseThaiDate(s);
      return d ? { ok: true, value: d } : { ok: false, error: "วันเกิดอ่านไม่ได้ — พิมพ์ วว/ดด/ปปปป เช่น 06/06/2553" };
    }
    case "multi": {
      const opts = def.options ?? {};
      const keys = s
        .split(",")
        .filter((x) => x.trim())
        .map((x) => findOption(opts, x));
      if (keys.some((k) => !k)) return { ok: false, error: `${def.label}: เลือกได้ ${Object.values(opts).join(", ")}` };
      return { ok: true, value: joinPositions(keys as string[]) };
    }
    case "select": {
      const opts = def.options ?? {};
      const key = findOption(opts, s);
      return key ? { ok: true, value: key } : { ok: false, error: `${def.label}: เลือกได้ ${Object.values(opts).join(" / ")}` };
    }
  }
}
