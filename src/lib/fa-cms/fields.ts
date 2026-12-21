// แบบฟอร์มข้อมูลของหลังบ้านเว็บ FA Thailand (/fa-admin) — ใช้ได้ทั้งฝั่งเบราว์เซอร์ (วาดช่องกรอก) และฝั่งเซิร์ฟเวอร์ (ตรวจค่าก่อนบันทึก)
// ทุกหัวข้อ (แถบเมนู · ทีมชาติแต่ละชุด · ทำเนียบโค้ช · ติดต่อ ฯลฯ) อธิบายด้วยรายการช่อง Field ชุดเดียว
// ค่าที่ส่งมาจากเบราว์เซอร์ผ่าน sanitizeDoc() เสมอ: แปลงชนิดให้ตรง ตัดช่องที่ไม่รู้จัก ลิงก์ต้องเป็น / http(s) mailto tel เท่านั้น

export type Option = { value: string; label: string };

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "url"; required?: boolean; placeholder?: string; hint?: string; wide?: boolean }
  | { key: string; label: string; type: "number"; hint?: string }
  // วันที่แบบ ค.ศ. ปปปป-ดด-วว (ช่องเลือกวันที่ของเบราว์เซอร์)
  | { key: string; label: string; type: "date"; hint?: string }
  | { key: string; label: string; type: "select"; options: Option[]; required?: boolean; hint?: string }
  | { key: string; label: string; type: "bool"; hint?: string }
  // photo = ค่าเป็น { src, credit, cut, size } แบบรูปบุคคลของทีมชาติ · ไม่ระบุ = ค่าเป็นที่อยู่รูป (ข้อความ)
  | { key: string; label: string; type: "image"; photo?: boolean; hint?: string }
  | { key: string; label: string; type: "tags"; hint?: string }
  // fixed = จำนวนรายการคงที่ (แก้ได้แต่เพิ่ม/ลบ/สลับไม่ได้) · summary = ช่องที่ใช้เป็นชื่อรายการตอนพับไว้
  | { key: string; label: string; type: "list"; item: string; fields: Field[]; fixed?: boolean; summary?: string[]; hint?: string; max?: number };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

const LIMIT = { text: 500, url: 2000, textarea: 20000 } as const;

// ลิงก์ที่ยอมให้บันทึก: ในเว็บ (/...) · เว็บอื่น (http/https) · อีเมล · โทรศัพท์ — กันลิงก์ javascript: และแบบแปลกอื่นๆ
export function safeHref(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  if (s.startsWith("/") && !s.startsWith("//")) return s.slice(0, LIMIT.url);
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s.slice(0, LIMIT.url);
  return null;
}

// รูป: ไฟล์ในเว็บ (/...) หรือรูปที่อัปโหลดขึ้นที่เก็บไฟล์ของเว็บเท่านั้น — หน้าเว็บแสดงรูปด้วย next/image ซึ่งเปิดได้เฉพาะโดเมนที่ตั้งไว้
// (ต้องตรงกับ images.remotePatterns ใน next.config.ts) · รูปจากเว็บอื่นถูกตัดทิ้ง ไม่งั้นทั้งหน้าจะแสดงไม่ได้
const IMAGE_HOSTS = ["rgqahrqwxwhaechiodzf.supabase.co", "res.cloudinary.com"];
export function safeImage(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.startsWith("/") && !s.startsWith("//")) return s.slice(0, LIMIT.url);
  try {
    const u = new URL(s);
    return u.protocol === "https:" && IMAGE_HOSTS.includes(u.hostname) ? s.slice(0, LIMIT.url) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : typeof v === "number" ? String(v) : "");

function sanitizePhoto(v: unknown) {
  if (typeof v === "string") v = { src: v };
  if (!isObj(v)) return null;
  const src = safeImage(v.src);
  if (!src) return null;
  const c = isObj(v.credit) ? v.credit : null;
  const credit = c
    ? { file: str(c.file, LIMIT.text), artist: str(c.artist, LIMIT.text) || null, license: str(c.license, LIMIT.text), page: safeHref(c.page) }
    : null;
  const size = Array.isArray(v.size) && v.size.length === 2 && v.size.every((n) => typeof n === "number" && n > 0) ? (v.size as [number, number]) : undefined;
  return { src, credit, ...(v.cut === true ? { cut: true } : {}), ...(size ? { size } : {}) };
}

function sanitizeValue(f: Field, v: unknown): unknown {
  switch (f.type) {
    case "text":
    case "textarea": {
      const s = str(v, LIMIT[f.type]);
      return s || (f.required ? "" : null);
    }
    case "url": {
      const s = safeHref(v);
      return s ?? (f.required ? "" : null);
    }
    case "date": {
      const s = typeof v === "string" ? v.trim() : "";
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
    }
    case "number": {
      const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v.replace(/,/g, "")) : NaN;
      return Number.isFinite(n) ? n : null;
    }
    case "select": {
      const s = typeof v === "string" ? v : "";
      if (f.options.some((o) => o.value === s) && s !== "") return s;
      return f.required ? f.options[0]?.value ?? "" : null;
    }
    case "bool":
      return v === true || v === "true" || v === "on";
    case "image":
      return f.photo ? sanitizePhoto(v) : safeImage(v);
    case "tags":
      return (Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : [])
        .map((x) => str(x, LIMIT.text))
        .filter(Boolean)
        .slice(0, 100);
    case "list":
      return sanitizeList(f, v);
  }
}

export function sanitizeItem(fields: Field[], raw: unknown): Obj {
  const src = isObj(raw) ? raw : {};
  const out: Obj = {};
  for (const f of fields) out[f.key] = sanitizeValue(f, src[f.key]);
  return out;
}

// รายการว่างทั้งแถว (ไม่ได้กรอกช่องข้อความ/ลิงก์/รูปเลย) ถูกตัดทิ้ง — กดเพิ่มแถวแล้วไม่กรอกจะไม่กลายเป็นแถวว่างบนหน้าเว็บ
function blank(fields: Field[], item: Obj) {
  return fields.every((f) => {
    const v = item[f.key];
    if (f.type === "bool" || f.type === "select" || f.type === "number" || f.type === "date") return true;
    if (f.type === "list" || f.type === "tags") return !Array.isArray(v) || v.length === 0;
    return v == null || v === "";
  });
}

function sanitizeList(f: Extract<Field, { type: "list" }>, v: unknown): Obj[] {
  const rows = (Array.isArray(v) ? v : []).slice(0, f.max ?? 1000).map((x) => sanitizeItem(f.fields, x));
  return f.fixed ? rows : rows.filter((r) => !blank(f.fields, r));
}

export function sanitizeDoc(fields: Field[], raw: unknown): Obj {
  return sanitizeItem(fields, raw);
}

// ค่าเริ่มต้นของรายการใหม่ (กดปุ่มเพิ่ม)
export function emptyItem(fields: Field[]): Obj {
  const out: Obj = {};
  for (const f of fields) {
    out[f.key] =
      f.type === "bool" ? false : f.type === "list" || f.type === "tags" ? [] : f.type === "select" ? (f.required ? f.options[0]?.value ?? "" : null) : f.type === "text" || f.type === "textarea" || f.type === "url" ? "" : null;
  }
  return out;
}
