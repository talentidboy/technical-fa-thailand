"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Inbox,
  GraduationCap,
  BookOpen,
  KeyRound,
  CalendarClock,
  BarChart3,
  Bug,
  History,
  ScanSearch,
  PenLine,
  CalendarCheck,
  Star,
  Gauge,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { display } from "@/components/typefaces/display";
import { CoachCentreLogo } from "@/components/brand/SectionLogos";
import { HubLink } from "@/components/admin/HubLink";
import { ManageExits } from "@/components/admin/ManageExits";
import { SidebarShell } from "@/components/admin/SidebarShell";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  // เฉพาะผู้ที่จัดการข้อมูลได้ (canManage)
  manage?: boolean;
  adminOnly?: boolean;
};

type NavGroup = { title: string; items: NavItem[] };

// แถบเมนูของศูนย์อบรมผู้ฝึกสอน — จัดกลุ่มตามงาน: งานอบรม → วิทยากร → ผู้ฝึกสอน → รายงานและระบบ
// โครงเดียวกับระบบจัดการทุกหมวด (SidebarShell + ทางออก ManageExits) · เจ้าหน้าที่ (STAFF) เห็นตามสิทธิ์: manage = ต้องได้สิทธิ์จัดการ · adminOnly = ผู้ดูแลระบบเท่านั้น
export function Sidebar({
  email,
  role,
  manager,
  pendingRequestCount = 0,
  renewalRequestCount = 0,
  errorCount = 0,
  trainingCount = 0,
  interestCount = 0,
}: {
  email: string;
  role: string;
  manager: boolean;
  pendingRequestCount?: number;
  renewalRequestCount?: number;
  errorCount?: number;
  // ผู้สมัครรออนุมัติ + ผู้เข้าอบรมรอผล (ทุกรุ่น)
  trainingCount?: number;
  // วิทยากรลงชื่อสนใจ รอจัดสรร
  interestCount?: number;
}) {
  const pathname = usePathname();
  const isAdmin = role === "ADMIN";
  const roleLabel = role === "ADMIN" ? "ผู้ดูแลระบบ" : role === "STAFF" ? "เจ้าหน้าที่" : role;

  const menu: NavGroup[] = [
    {
      title: "งานอบรม",
      items: [
        { href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard },
        { href: "/course-sessions", label: "รุ่นอบรม", icon: BookOpen, badge: trainingCount, manage: true },
        { href: "/renewals", label: "ต่ออายุใบอนุญาต", icon: CalendarClock, badge: renewalRequestCount, manage: true },
        { href: "/signatures", label: "ลายเซ็นใบประกาศ", icon: PenLine, manage: true },
      ],
    },
    {
      title: "วิทยากร",
      items: [
        { href: "/instructors", label: "รายชื่อและสถิติ", icon: GraduationCap },
        { href: "/instructors/allocation", label: "จัดสรรวิทยากร", icon: CalendarCheck, badge: interestCount, manage: true },
        { href: "/instructors/evaluations", label: "ประเมินวิทยากร", icon: Star },
      ],
    },
    {
      title: "ผู้ฝึกสอน",
      items: [
        { href: "/coaches", label: "รายชื่อผู้ฝึกสอน", icon: Users },
        { href: "/coaches/accounts", label: "บัญชีผู้ฝึกสอน", icon: KeyRound, manage: true },
        { href: "/requests", label: "คำขอแก้ไขข้อมูล", icon: Inbox, badge: pendingRequestCount, manage: true },
        { href: "/coaches/data-check", label: "ตรวจข้อมูล", icon: ScanSearch, manage: true },
      ],
    },
    {
      title: "รายงานและระบบ",
      items: [
        { href: "/reports", label: "รายงานการอบรม", icon: BarChart3 },
        { href: "/audit", label: "บันทึกการแก้ไข", icon: History, adminOnly: true },
        { href: "/errors", label: "บันทึกข้อผิดพลาด", icon: Bug, badge: errorCount, adminOnly: true },
        { href: "/dashboard/web-vitals", label: "ความเร็วจากผู้ใช้จริง", icon: Gauge, adminOnly: true },
      ],
    },
  ];
  const groups = menu
    .map((g) => ({ ...g, items: g.items.filter((i) => (isAdmin || !i.adminOnly) && (manager || !i.manage)) }))
    .filter((g) => g.items.length > 0);

  // เมนูที่ตรงที่สุด (ที่อยู่ยาวที่สุดที่ขึ้นต้นตรงกัน) — /instructors/allocation ไม่ทำให้ "รายชื่อและสถิติ" ติดไปด้วย
  const all = groups.flatMap((g) => g.items.map((i) => i.href));
  const activeHref = all
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  const navLink = ({ href, label, icon: Icon, badge }: NavItem) => {
    const active = href === activeHref;
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
          active ? "bg-white text-[#04223a]" : "text-white/70 hover:bg-white/10 hover:text-white"
        }`}
      >
        <Icon className={`h-4 w-4 flex-none ${active ? "text-[#073c5e]" : "text-white/45"}`} strokeWidth={2} />
        <span className="flex-1">{label}</span>
        {Boolean(badge) && <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold leading-none text-[#04223a]">{badge}</span>}
      </Link>
    );
  };

  // แถบบนมือถือ: โลโก้สมาคมฯ + ชื่อหมวด
  const brand = (
    <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
      <BrandLogo tone="white" className="h-9" />
      <div className="min-w-0">
        <p className={`${display.className} truncate text-sm font-semibold leading-tight text-white`}>ศูนย์อบรมผู้ฝึกสอนฟุตบอล</p>
        <p className="truncate text-[11px] text-white/50">Coach Education · FA Thailand</p>
      </div>
    </Link>
  );

  // แผงเมนู: โลโก้สมาคมฯ + โลโก้ศูนย์อบรม (AFC) แล้วชื่อหมวดบรรทัดล่าง
  const panelBrand = (
    <Link href="/dashboard" className="block min-w-0">
      <span className="flex items-center gap-3">
        <BrandLogo tone="white" className="h-9" />
        <span className="h-7 w-px flex-none bg-white/20" />
        <CoachCentreLogo tone="white" className="h-6" />
      </span>
      <span className={`${display.className} mt-3 block truncate text-sm font-semibold leading-tight text-white`}>ศูนย์อบรมผู้ฝึกสอนฟุตบอล</span>
      <span className="block truncate text-[11px] text-white/50">Coach Education · FA Thailand</span>
    </Link>
  );

  return (
    <SidebarShell brand={panelBrand} bar={brand} bg="#04223a" accent="#fbbf24" dot={manager && pendingRequestCount + renewalRequestCount + trainingCount + interestCount > 0}>
      <div className="flex-none px-3 pt-1">
        <HubLink />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {groups.map((g) => (
          <div key={g.title} className="space-y-0.5">
            <p className="px-3 pb-1.5 text-[11px] font-semibold text-white/40">{g.title}</p>
            {g.items.map(navLink)}
          </div>
        ))}
        {/* เงาจางท้ายเมนู: จอเตี้ยแล้วรายการล่างถูกตัด → บอกว่าเลื่อนลงได้อีก (เลื่อนสุดแล้วเงาอยู่ใต้รายการสุดท้าย ไม่บัง) */}
        <div aria-hidden className="pointer-events-none sticky bottom-0 -mx-3 -mb-4 h-8 bg-linear-to-t from-[#04223a] to-transparent" />
      </nav>

      <ManageExits site="/coach-center" email={email} roleLabel={roleLabel} />
    </SidebarShell>
  );
}
