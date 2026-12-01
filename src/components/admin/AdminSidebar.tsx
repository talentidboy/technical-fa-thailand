"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  CircleHelp,
  Clapperboard,
  ClipboardList,
  FileText,
  Handshake,
  Images,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Megaphone,
  Quote,
  Timer,
  Trophy,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { display } from "@/components/fonts";
import { AdminSwitcher } from "./AdminSwitcher";
import { ManageExits } from "./ManageExits";
import { SidebarShell } from "./SidebarShell";
import { ADMIN_AREAS } from "./areas";

// ไอคอนของเมนู (ส่งเป็นชื่อจากฝั่งเซิร์ฟเวอร์ — ส่งตัวคอมโพเนนต์ข้ามไม่ได้)
const ICONS = {
  award: Award,
  book: BookOpen,
  calendar: CalendarDays,
  calendarHeart: CalendarHeart,
  help: CircleHelp,
  clapper: Clapperboard,
  clipboard: ClipboardList,
  file: FileText,
  handshake: Handshake,
  images: Images,
  dashboard: LayoutDashboard,
  tasks: ListChecks,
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

// แถบซ้ายของระบบจัดการ (ทุกหมวดใช้รูปแบบเดียวกัน): โลโก้ + ชื่อหมวด (กดแล้วกลับหน้าแรกของหมวดนี้) · ปุ่มสลับระบบจัดการ · เมนูของหมวด · ทางออกชุดเดียวกันทุกหมวด
export function AdminSidebar({
  area,
  title,
  items,
  email,
  role,
}: {
  area: string;
  title: string;
  items: AdminNavItem[];
  email: string;
  role: string;
}) {
  const pathname = usePathname();
  const isAdmin = role === "ADMIN";
  const def = ADMIN_AREAS.find((a) => a.key === area);
  const hex = def?.hex ?? "#04223a";
  const isActive = (it: AdminNavItem) =>
    it.active ?? (pathname === it.href || (it.match ?? []).some((m) => pathname.startsWith(m)));

  const brand = (
    <Link href={def?.href ?? "/admin"} className="flex min-w-0 items-center gap-2.5">
      <BrandLogo tone="white" className="h-9" />
      <span className="min-w-0">
        <span className={`${display.className} block truncate text-sm font-semibold leading-tight text-white`}>{title}</span>
        <span className="block truncate text-[11px] text-white/50">ระบบจัดการ · FA Thailand</span>
      </span>
    </Link>
  );

  return (
    <SidebarShell brand={brand} bg="#04223a" accent={hex === "#04223a" ? "#fbbf24" : hex}>
      <div className="flex-none px-3">
        <AdminSwitcher current={area} isAdmin={isAdmin} wide />
      </div>

      <nav aria-label="เมนูระบบจัดการ" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-1.5 text-[11px] font-semibold text-white/40">เมนู</p>
        {items.map((it) => {
          const Icon = ICONS[it.icon];
          const active = isActive(it);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-white text-[#04223a]" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon className="h-4.5 w-4.5 flex-none" />
              <span className="flex-1">{it.label}</span>
              {it.badge != null && <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold leading-none ${active ? "bg-slate-100 text-slate-600" : "bg-white/10 text-white/70"}`}>{it.badge}</span>}
            </Link>
          );
        })}
      </nav>

      <ManageExits site={def?.site} hub={area === "hub"} email={email} roleLabel={isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
