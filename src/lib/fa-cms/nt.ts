// ข้อมูลกลางของ "ฐานข้อมูลนักฟุตบอล + รอบเรียกตัว" (ตาราง nt_players / nt_callups / nt_callup_players) — ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และหน้าแอดมินฝั่งเบราว์เซอร์

export type Pos = "GK" | "DF" | "MF" | "FW";
export const POS_LIST: { value: Pos; label: string; short: string }[] = [
  { value: "GK", label: "ผู้รักษาประตู", short: "GK" },
  { value: "DF", label: "กองหลัง", short: "DF" },
  { value: "MF", label: "กองกลาง", short: "MF" },
  { value: "FW", label: "กองหน้า", short: "FW" },
];
export const isPos = (v: unknown): v is Pos => v === "GK" || v === "DF" || v === "MF" || v === "FW";
export const posRank = (p: string | null) => (isPos(p) ? ["GK", "DF", "MF", "FW"].indexOf(p) : 4);
export const posLabel = (p: string | null) => POS_LIST.find((x) => x.value === p)?.label ?? "ไม่ระบุตำแหน่ง";

// ทีมหญิง = รายชื่อนักฟุตบอลหญิง (กรองตอนเพิ่มคนเข้ารอบเรียกตัว)
export type Gender = "M" | "F";
export const teamGender = (group: string): Gender => (/หญิง/.test(group) ? "F" : "M");

// รูปนักฟุตบอล — cut = ภาพตัดพื้นหลัง (พื้นโปร่งใส) ใช้ทำแถวนักเตะตัวใหญ่บนหน้าทีม · credit = เครดิตภาพเดิม (Wikimedia)
export type NtPhoto = { src: string; credit: unknown; cut?: boolean; size?: [number, number] };

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const parts = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { y: y + 543, m: TH_MONTHS[m - 1], d };
};

// ช่วงเวลาของรอบเรียกตัวแบบเดียวกับข้อมูลเดิม: "26 ส.ค. 2568" · "17-26 มี.ค. 2568" · "12 ก.พ. - 1 มี.ค. 2568"
export function thaiPeriod(start: string, end: string | null): string {
  const a = parts(start);
  if (!end || end === start) return `${a.d} ${a.m} ${a.y}`;
  const b = parts(end);
  if (a.y !== b.y) return `${a.d} ${a.m} ${a.y} - ${b.d} ${b.m} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${a.m} - ${b.d} ${b.m} ${b.y}`;
  return `${a.d}-${b.d} ${b.m} ${b.y}`;
}

// อายุจากวันเกิด (YYYY-MM-DD)
export function ageOf(dob: string | null, today = new Date()) {
  if (!dob) return null;
  const [y, m, d] = dob.split("-").map(Number);
  let a = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) a--;
  return a;
}
