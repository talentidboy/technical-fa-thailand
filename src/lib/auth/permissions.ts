// สิทธิ์เข้าแต่ละส่วนของระบบจัดการ (ใช้ได้ทั้งฝั่ง server และ client — ไม่มีการอ่านฐานข้อมูลในไฟล์นี้)
// ADMIN = ทุกส่วน + ผู้ใช้งานระบบ + บันทึกการแก้ไข · FA_STAFF = เว็บ FA Thailand อย่างเดียว · STAFF = ตามที่ผู้ดูแลระบบเลือกให้รายคน
// เก็บในคอลัมน์ system_users.permissions เช่น "coach:manage,academy,g15" · null = บัญชีเดิมก่อนมีระบบนี้ (เข้าได้เท่าเดิม)
export const AREAS = [
  { key: "coach", label: "ศูนย์อบรมผู้ฝึกสอน", short: "ผู้ฝึกสอน", desc: "ผู้ฝึกสอน รุ่นอบรม วิทยากร รายงาน" },
  { key: "academy", label: "Academy Licensing", short: "อคาเดมี", desc: "ทะเบียนอคาเดมี ตรวจใบสมัคร ใบอนุญาต" },
  { key: "g15", label: "G15 Women's Series", short: "G15", desc: "ทีม นักเตะ ผลการแข่งขัน" },
  { key: "play", label: "Play and Learn", short: "Play & Learn", desc: "ข้อความ ศูนย์ฝึก กิจกรรม" },
  { key: "data", label: "ศูนย์ข้อมูลและบทความ", short: "บทความ", desc: "เพิ่มและลบบทความด้านเทคนิค" },
  { key: "talent", label: "Talent ID", short: "Talent ID", desc: "ข้อมูลนักกีฬา อีเวนต์คัดเลือก การประเมิน" },
  { key: "calendar", label: "ปฏิทินงาน", short: "ปฏิทิน", desc: "กิจกรรมและกำหนดการของฝ่ายฯ" },
  { key: "fa-site", label: "เว็บ FA Thailand", short: "เว็บ FA", desc: "ข่าว หน้าแรก ฟุตบอลทีมชาติไทย" },
] as const;
export type Area = (typeof AREAS)[number]["key"];

export const STAFF_ROLES = {
  ADMIN: { label: "ผู้ดูแลระบบ", desc: "เข้าได้ทุกส่วน และจัดการผู้ใช้งานได้" },
  STAFF: { label: "เจ้าหน้าที่ฝ่ายเทคนิค", desc: "เข้าได้เฉพาะส่วนที่เลือกให้" },
  FA_STAFF: { label: "เจ้าหน้าที่เว็บ FA Thailand", desc: "เข้าได้เฉพาะเว็บ FA Thailand ผ่านหน้าเข้าสู่ระบบของเว็บนั้น" },
} as const;
export type StaffRole = keyof typeof STAFF_ROLES;
export const isStaffAccount = (role: string): role is StaffRole => role in STAFF_ROLES;

// เฉพาะศูนย์อบรมผู้ฝึกสอนที่แยก "ดูข้อมูล" กับ "จัดการ" (อนุมัติ แก้ไข ลบ ออกใบประกาศ) — ส่วนอื่นเข้าได้ = จัดการได้
export const HAS_LEVELS: Area[] = ["coach"];

const LEGACY = "coach,academy,g15,play,data,talent,calendar";
type Who = { role: string; permissions?: string | null };
export type Access = "none" | "view" | "manage";

export function accessOf(user: Who | null | undefined, area: Area): Access {
  if (!user) return "none";
  if (user.role === "ADMIN") return "manage";
  if (user.role === "FA_STAFF") return area === "fa-site" ? "manage" : "none";
  if (user.role !== "STAFF") return "none";
  const list = (user.permissions ?? LEGACY).split(",");
  if (list.includes(`${area}:manage`)) return "manage";
  if (!list.includes(area)) return "none";
  return HAS_LEVELS.includes(area) ? "view" : "manage";
}
export const can = (user: Who | null | undefined, area: Area) => accessOf(user, area) !== "none";
export const canManage = (user: Who | null | undefined, area: Area) => accessOf(user, area) === "manage";
