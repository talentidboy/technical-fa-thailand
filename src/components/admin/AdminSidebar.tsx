"use client";

import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  Bug,
  CalendarDays,
  CalendarHeart,
  CircleHelp,
  Clapperboard,
  ClipboardList,
  FileText,
  Gauge,
  Handshake,
  History,
  Images,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Quote,
  Timer,
  Trophy,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AdminMenu, MenuBrand } from "./AdminMenu";
import { ManageExits } from "./ManageExits";
import { SidebarShell } from "./SidebarShell";
import { ADMIN_AREAS } from "./areas";

// ไอคอนของเมนู (ส่งเป็นชื่อจากฝั่งเซิร์ฟเวอร์ — ส่งตัวคอมโพเนนต์ข้ามไม่ได้)
const ICONS = {
  award: Award,
  book: BookOpen,
  bug: Bug,
  calendar: CalendarDays,
  calendarHeart: CalendarHeart,
  help: CircleHelp,
  clapper: Clapperboard,
  clipboard: ClipboardList,
  file: FileText,
  gauge: Gauge,
  handshake: Handshake,
  history: History,
  images: Images,
  dashboard: LayoutDashboard,
  pin: MapPin,
  megaphone: Megaphone,
  quote: Quote,
  timer: Timer,
  trophy: Trophy,
  users: UsersRound,
} satisfies Record<string, LucideIcon>;

export type AdminNavItem = {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  badge?: number | null;
  // กำหนดเองเมื่อเมนูอิงพารามิเตอร์ในลิงก์ (เช่น ?tab=) · ไม่กำหนด = ดูจาก path
  active?: boolean;
  // path อื่นที่นับเป็นเมนูนี้ (เช่น หน้ารายละเอียดนัด/ทีม)
  match?: string[];
};

// แถบซ้ายของหมวดที่มีเมนูสั้น (G15 · Play and Learn · บทความ · ปฏิทิน · ผู้ดูแลระบบ)
export function AdminSidebar({ area, title, items, email, role }: { area: string; title: string; items: AdminNavItem[]; email: string; role: string }) {
  const pathname = usePathname();
  const def = ADMIN_AREAS.find((a) => a.key === area);
  const menu = items.map((it) => ({
    href: it.href,
    label: it.label,
    icon: ICONS[it.icon],
    badge: it.badge,
    active: it.active ?? (pathname === it.href || (it.match ?? []).some((m) => pathname.startsWith(m))),
  }));

  return (
    <SidebarShell brand={<MenuBrand href={def?.href ?? "/admin"} title={title} logo={<BrandLogo tone="navy" className="h-9" />} />}>
      <AdminMenu label={`เมนู${title}`} groups={[{ items: menu }]} />
      <ManageExits site={def?.site} email={email} roleLabel={role === "ADMIN" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
