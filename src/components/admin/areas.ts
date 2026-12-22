import type { LucideIcon } from "lucide-react";
import { can, type Area } from "@/lib/auth/permissions";
import { CalendarDays, Database, Globe, GraduationCap, History, ShieldCheck, Sparkles, Target, Trophy, UsersRound } from "lucide-react";

// ระบบจัดการทุกหมวดของฝ่ายเทคนิค — เมนูใหญ่ในหน้าเลือกระบบจัดการ (/admin)
export type AdminArea = {
  key: string;
  label: string;
  desc: string;
  // หน้าแรกของระบบจัดการหมวดนี้ (โลโก้แถบซ้ายพามาที่นี่)
  href: string;
  // หน้าเว็บของหมวดที่คนทั่วไปเห็น — ลิงก์ "ดูหน้าเว็บของหมวดนี้" ท้ายแถบซ้าย (ไม่มี = หมวดนี้ไม่มีหน้าเว็บ)
  site?: string;
  icon: LucideIcon;
  hex: string;
  adminOnly?: boolean;
};

export const ADMIN_AREAS: AdminArea[] = [
  {
    key: "coach",
    label: "ศูนย์อบรมผู้ฝึกสอน",
    desc: "ผู้ฝึกสอน ใบอนุญาต หลักสูตรอบรม การต่ออายุ",
    href: "/dashboard",
    site: "/coach-center",
    icon: GraduationCap,
    hex: "#04223a",
  },
  {
    key: "academy",
    label: "Academy Licensing",
    desc: "ทะเบียนอคาเดมี ใบอนุญาต ใบสมัคร",
    href: "/academies/manage",
    site: "/academies",
    icon: ShieldCheck,
    hex: "#0b1f44",
  },
  {
    key: "g15",
    label: "G15 Women's Series",
    desc: "ทีม นักเตะ ผลการแข่งขัน ถ่ายทอดสด",
    href: "/g15-womens-series/manage",
    site: "/g15-womens-series",
    icon: Trophy,
    hex: "#210d4f",
  },
  { key: "play", label: "Play and Learn", desc: "ข้อความ ศูนย์ฝึก พาสปอร์ต กิจกรรม", href: "/play-and-learn/manage", site: "/play-and-learn", icon: Sparkles, hex: "#881337" },
  { key: "data", label: "ศูนย์ข้อมูลและบทความ", desc: "เพิ่ม/ลบบทความด้านเทคนิค", href: "/training-centre/manage", site: "/training-centre", icon: Database, hex: "#0c4a6e" },
  { key: "talent", label: "Talent ID", desc: "อีเวนต์คัดเลือก ผู้สมัคร จัดทีม ลงทะเบียน ประเมิน Scout", href: "/talent-id/manage", site: "/talent-id", icon: Target, hex: "#0b1b34" },
  { key: "calendar", label: "ปฏิทินงาน", desc: "กิจกรรมและกำหนดการของฝ่ายฯ", href: "/calendar", icon: CalendarDays, hex: "#155e75" },
  // หลังบ้านเว็บ FA Thailand แยกจากฝ่ายเทคนิค (/fa-admin) — ผู้ดูแลระบบเข้าได้ทั้งสองฝั่ง
  { key: "fa-site", label: "เว็บ FA Thailand", desc: "ข่าว แถบเมนู ฟุตบอลทีมชาติไทย", href: "/fa-admin", site: "/", icon: Globe, hex: "#041627" },
  { key: "users", label: "ผู้ใช้งานระบบ", desc: "บัญชีเจ้าหน้าที่ และสิทธิ์เข้าแต่ละส่วน", href: "/users", icon: UsersRound, hex: "#334155", adminOnly: true },
  { key: "audit", label: "บันทึกการแก้ไข", desc: "ใครแก้อะไร เมื่อไร", href: "/audit", icon: History, hex: "#475569", adminOnly: true },
];

// ส่วนที่บัญชีนี้เข้าได้ (การ์ดในหน้า /admin)
export const areasFor = (user: { role: string; permissions: string | null }) => ADMIN_AREAS.filter((a) => user.role === "ADMIN" || (!a.adminOnly && can(user, a.key as Area)));
