// Talent ID — ค่าคงที่และป้ายกำกับ (ใช้ทั้งฝั่งเจ้าหน้าที่และหน้าของนักกีฬา)

export const GENDERS = { M: "ชาย", F: "หญิง" } as const;
export type Gender = keyof typeof GENDERS;
export const isGender = (g: unknown): g is Gender => g === "M" || g === "F";

// ตำแหน่ง 11 แบบ ชื่อตามไฟล์ Airtable ของ Talent ID · no = เบอร์ในใบให้คะแนนสเกาต์ · paper = ตัวย่อบนใบ
export const POSITION_INFO = {
  GK: { th: "ผู้รักษาประตู", en: "Goalkeeper", group: "GK", no: 1, paper: "GK" },
  RB: { th: "แบ็คขวา", en: "Right Back", group: "DF", no: 2, paper: "RB" },
  LB: { th: "แบ็คซ้าย", en: "Left Back", group: "DF", no: 3, paper: "LB" },
  RCB: { th: "เซ็นเตอร์ขวา", en: "Right Centerback", group: "DF", no: 4, paper: "CB" },
  LCB: { th: "เซ็นเตอร์ซ้าย", en: "Left Centerback", group: "DF", no: 5, paper: "CB" },
  CDM: { th: "กองกลางตัวรับ", en: "Defensive Midfielder", group: "MF", no: 6, paper: "CDM" },
  CM: { th: "กองกลาง", en: "Central Midfielder", group: "MF", no: 8, paper: "CM" },
  CAM: { th: "กองกลางตัวรุก", en: "Attacking Midfielder", group: "MF", no: 10, paper: "CAM" },
  LW: { th: "ปีกซ้าย", en: "Left Winger", group: "FW", no: 7, paper: "LW" },
  RW: { th: "ปีกขวา", en: "Right Winger", group: "FW", no: 11, paper: "RW" },
  ST: { th: "หน้าเป้า", en: "Striker", group: "FW", no: 9, paper: "ST" },
} as const;
export type Position = keyof typeof POSITION_INFO;
export const POSITION_ORDER = Object.keys(POSITION_INFO) as Position[];
// ชื่อเต็มแบบในไฟล์ เช่น "เซ็นเตอร์ขวา / Right Centerback" (ใช้ในตารางและช่องเลือก)
export const POSITIONS = Object.fromEntries(POSITION_ORDER.map((k) => [k, `${POSITION_INFO[k].th} / ${POSITION_INFO[k].en}`])) as Record<Position, string>;
// ค่าแบบกว้างเดิม — เหลือเฉพาะคนที่ยังไม่ได้เลือกตำแหน่งละเอียด (อ่านได้ แต่เลือกใหม่ไม่ได้)
const OLD_POSITIONS: Record<string, string> = { DF: "กองหลัง", MF: "กองกลาง", FW: "กองหน้า" };
export const isPosition = (p?: string | null): p is Position => !!p && Object.hasOwn(POSITION_INFO, p);
export const isDayPosition = (p: string) => isPosition(p) || Object.hasOwn(OLD_POSITIONS, p);
export const posGroup = (p?: string | null): string | null => (isPosition(p) ? POSITION_INFO[p].group : p && Object.hasOwn(OLD_POSITIONS, p) ? p : null);
export const posLabel = (p?: string | null) => (isPosition(p) ? POSITION_INFO[p].th : p && Object.hasOwn(OLD_POSITIONS, p) ? OLD_POSITIONS[p] : "—");
export const posShort = (p?: string | null) => (isPosition(p) ? POSITION_INFO[p].paper : (p ?? ""));
// ตำแหน่งรองมีได้หลายตำแหน่ง เก็บคั่นด้วย , เช่น "LCB,CDM"
export const posList = (v?: string | null) =>
  (v ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(isDayPosition);
export const posLabels = (v?: string | null) => posList(v).map(posLabel).join(", ");
// ค่าจากฟอร์ม → ตำแหน่งรองที่เก็บ (เรียงตามลำดับ ไม่ซ้ำตำแหน่งหลัก)
export const joinPositions = (list: string[], main?: string | null) => POSITION_ORDER.filter((k) => k !== main && list.includes(k)).join(",") || null;

// ทีมวันงานเก็บเป็นเลข 1–9 แสดงเป็น A–I · สีประจำทีมตามใบให้คะแนนสเกาต์ (A ส้ม B เขียว C ชมพู)
export const teamName = (t: number) => String.fromCharCode(64 + t);
const TEAM_COLORS = ["#ffc331", "#c1ff72", "#ffafd7", "#9fd8ff", "#d9c2ff", "#ffd9b0", "#a8f0dc", "#e2e2e2", "#fff27a"];
export const teamColor = (t: number | null) => (t ? (TEAM_COLORS[t - 1] ?? "#e2e2e2") : "#e2e2e2");

export const FEET = { R: "ขวา", L: "ซ้าย", B: "ได้ทั้งสองข้าง" } as const;
export const footLabel = (f?: string | null) => (f && f in FEET ? FEET[f as keyof typeof FEET] : "—");

export const EVENT_KINDS = {
  TALENT_ID: "Talent ID (รอบคัดเลือก)",
  CAMP: "เรียกเข้าแคมป์",
  SPECIAL: "คัดเลือกพิเศษ",
  EXTERNAL: "อีเวนต์ภายนอก",
} as const;
export const kindLabel = (k: string) => EVENT_KINDS[k as keyof typeof EVENT_KINDS] ?? k;

export const SESSIONS = { MORNING: "ช่วงเช้า", AFTERNOON: "ช่วงบ่าย", FULL: "ทั้งวัน" } as const;
export const sessionLabel = (s: string) => SESSIONS[s as keyof typeof SESSIONS] ?? s;

// APPLY = นักกีฬาสมัครเอง (เจ้าหน้าที่คัดรายชื่อ) · INVITE = เจ้าหน้าที่เรียกตัว (นักกีฬายืนยัน/สละสิทธิ์)
export const REG_MODES = { APPLY: "เปิดรับสมัคร", INVITE: "เรียกตัว / เชิญเท่านั้น" } as const;

// ขั้นตอนของอีเวนต์ (ตามลำดับ)
export const EVENT_STATUS = {
  DRAFT: { label: "เตรียมการ", tone: "slate" },
  OPEN: { label: "เปิดรับสมัคร", tone: "green" },
  CLOSED: { label: "ปิดรับ · ตรวจรายชื่อ", tone: "gold" },
  ANNOUNCED: { label: "ประกาศผู้มีสิทธิ์", tone: "blue" },
  DONE: { label: "คัดเลือกเสร็จ", tone: "slate" },
} as const;
export type EventStatus = keyof typeof EVENT_STATUS;
export const EVENT_FLOW: EventStatus[] = ["DRAFT", "OPEN", "CLOSED", "ANNOUNCED", "DONE"];
export const eventStatusLabel = (s: string) => EVENT_STATUS[s as EventStatus]?.label ?? s;

export const ENTRY_STATUS = {
  APPLIED: { label: "สมัครแล้ว", tone: "gold" },
  SELECTED: { label: "ได้สิทธิ์ · รอยืนยัน", tone: "blue" },
  CONFIRMED: { label: "ยืนยันแล้ว", tone: "green" },
  DECLINED: { label: "สละสิทธิ์", tone: "red" },
  REJECTED: { label: "ไม่ผ่านการคัดรายชื่อ", tone: "slate" },
} as const;
export type EntryStatus = keyof typeof ENTRY_STATUS;
export const entryStatusLabel = (s: string) => ENTRY_STATUS[s as EntryStatus]?.label ?? s;
// ได้สิทธิ์แล้ว (ประกาศรายชื่อสาธารณะ · นักกีฬาเห็นทีม/เบอร์)
export const ACTIVE_ENTRY: EntryStatus[] = ["SELECTED", "CONFIRMED"];
// อยู่ในรายชื่อของอีเวนต์ (จัดทีม · ลงทะเบียน · ประเมิน ทำได้กับทุกคนยกเว้นไม่ผ่าน/สละสิทธิ์ — ไม่ต้องรอให้สิทธิ์ก่อน)
export const ON_LIST: EntryStatus[] = ["APPLIED", "SELECTED", "CONFIRMED"];

export const GRADES = ["A", "B", "C", "D"] as const;
export const GRADE_TONE: Record<string, string> = { A: "bg-[#1e9e5a] text-white", B: "bg-[#2f6fdb] text-white", C: "bg-[#f2c62e] text-[#1f2328]", D: "bg-[#d93b3b] text-white" };

// นักกีฬาเห็นผลการคัดรายชื่อ (ได้สิทธิ์/ไม่ผ่าน/ทีม/เบอร์) เมื่อไร:
// รับสมัคร (APPLY) → หลังประกาศผู้มีสิทธิ์ (ANNOUNCED/DONE) เท่านั้น ระหว่างนั้นเห็นเป็น "สมัครแล้ว"
// เรียกตัว (INVITE) → เมื่ออีเวนต์ไม่ใช่ฉบับร่าง
export function resultVisible(ev: { regMode: string; status: string }) {
  return ev.regMode === "INVITE" ? ev.status !== "DRAFT" : ev.status === "ANNOUNCED" || ev.status === "DONE";
}
export function playerStatus(entry: { status: string; source: string }, ev: { regMode: string; status: string }) {
  if (resultVisible(ev)) return entry.status;
  return entry.source === "APPLIED" ? "APPLIED" : null; // เรียกตัวในอีเวนต์ฉบับร่าง = ยังไม่แสดง
}

// ค.ศ. → พ.ศ.
export const be = (year?: number | null) => (year ? year + 543 : null);
export const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;
export const bibText = (bib?: number | null) => (bib ? String(bib).padStart(3, "0") : "—");

export const thDate = (d?: Date | string | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Date(d).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", ...opts }) : "ยังไม่กำหนด";

// ข้อความใต้ QR ประจำตัวนักกีฬา (หน้าต่าง QR เด้งขึ้น)
export const PLAYER_QR_NOTE = "ยื่นให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน · เพิ่มความสว่างหน้าจอจะสแกนได้เร็วขึ้น";

// ---------- เข้าสู่ระบบนักกีฬา: เลขบัตรประชาชน + วันเกิด ----------
// ตัดขีด/ช่องว่างออก เหลือแต่ตัวเลข
export const cleanNationalId = (s: unknown) => String(s ?? "").replace(/\D/g, "");
// เลขบัตรประชาชนไทย 13 หลัก (ตรวจหลักสุดท้ายตามสูตรกรมการปกครอง)
export function isNationalId(s: string) {
  if (!/^\d{13}$/.test(s)) return false;
  const sum = [...s.slice(0, 12)].reduce((t, d, i) => t + Number(d) * (13 - i), 0);
  return (11 - (sum % 11)) % 10 === Number(s[12]);
}
// รหัสผ่านเริ่มต้น = วันเกิด วว ดด ปปปป (ค.ศ.) ติดกัน เช่น 6 มิ.ย. 2010 → 06062010
export function dobPassword(dob: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(dob.getUTCDate())}${p(dob.getUTCMonth() + 1)}${dob.getUTCFullYear()}`;
}
// แสดงเลขบัตรแบบปิดบางส่วน 1-2345-xxxxx-67-8
export const maskNationalId = (s: string | null | undefined) => (s && s.length === 13 ? `${s[0]}-${s.slice(1, 5)}-xxxxx-${s.slice(10, 12)}-${s[12]}` : "—");
// เลขบัตรแบบอ่านง่าย 1-2345-67890-12-3
export const formatNationalId = (s: string | null | undefined) => (s && s.length === 13 ? `${s[0]}-${s.slice(1, 5)}-${s.slice(5, 10)}-${s.slice(10, 12)}-${s[12]}` : (s ?? "—"));
