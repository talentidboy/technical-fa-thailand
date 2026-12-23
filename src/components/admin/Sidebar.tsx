"use client";

import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, CalendarClock, GraduationCap, Inbox, LayoutDashboard, PenLine, RotateCcw, ScanSearch, Users, type LucideIcon } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AdminMenu, MenuBrand } from "./AdminMenu";
import { ManageExits } from "./ManageExits";
import { SidebarShell } from "./SidebarShell";

// manage = เฉพาะผู้ที่จัดการข้อมูลได้ (canManage)
type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number; manage?: boolean };

// เมนูศูนย์อบรมผู้ฝึกสอน — จัดตามงาน: จัดอบรม → ผู้ฝึกสอน → รายงาน · ตัวเลข = งานที่รอทำ
// บันทึกการแก้ไข / ข้อผิดพลาด / ความเร็วเว็บ อยู่หมวดผู้ดูแลระบบ (SystemFrame)
export function Sidebar({
  email,
  role,
  manager,
  pendingRequestCount = 0,
  renewalRequestCount = 0,
  trainingCount = 0,
  interestCount = 0,
  resitCount = 0,
}: {
  email: string;
  role: string;
  manager: boolean;
  pendingRequestCount?: number;
  renewalRequestCount?: number;
  // ผู้สมัครรอคัดเลือก + ผู้เข้าอบรมรอผล (ทุกรุ่น)
  trainingCount?: number;
  // วิทยากรลงชื่อสนใจ รอจัดสรร
  interestCount?: number;
  // ผู้รอสอบซ่อมที่ยังไม่ได้นัด + รอบที่สอบแล้วรอผล
  resitCount?: number;
}) {
  const pathname = usePathname();

  const menu: { title?: string; items: NavItem[] }[] = [
    { items: [{ href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard }] },
    {
      title: "จัดอบรม",
      items: [
        { href: "/course-sessions", label: "รุ่นอบรม", icon: BookOpen, badge: trainingCount, manage: true },
        { href: "/course-sessions/resits", label: "สอบซ่อม", icon: RotateCcw, badge: resitCount, manage: true },
        { href: "/instructors", label: "วิทยากร", icon: GraduationCap, badge: manager ? interestCount : 0 },
        { href: "/signatures", label: "ลายเซ็นใบประกาศ", icon: PenLine, manage: true },
      ],
    },
    {
      title: "ผู้ฝึกสอน",
      items: [
        { href: "/coaches", label: "รายชื่อผู้ฝึกสอน", icon: Users },
        { href: "/renewals", label: "ต่ออายุใบอนุญาต", icon: CalendarClock, badge: renewalRequestCount, manage: true },
        { href: "/requests", label: "คำขอแก้ไขข้อมูล", icon: Inbox, badge: pendingRequestCount, manage: true },
        { href: "/coaches/data-check", label: "ตรวจข้อมูล", icon: ScanSearch, manage: true },
      ],
    },
    { title: "รายงาน", items: [{ href: "/reports", label: "รายงานการอบรม", icon: BarChart3 }] },
  ];
  const visible = menu.map((g) => ({ ...g, items: g.items.filter((i) => manager || !i.manage) })).filter((g) => g.items.length > 0);

  // เมนูที่ตรงที่สุด (ที่อยู่ยาวที่สุดที่ขึ้นต้นตรงกัน) — /course-sessions/resits ไม่ทำให้ "รุ่นอบรม" ติดไปด้วย
  const activeHref = visible
    .flatMap((g) => g.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <SidebarShell
      brand={<MenuBrand href="/dashboard" title="ศูนย์อบรมผู้ฝึกสอน" logo={<BrandLogo tone="navy" className="h-9" />} />}
      dot={manager && pendingRequestCount + renewalRequestCount + trainingCount + interestCount + resitCount > 0}
    >
      <AdminMenu label="เมนูศูนย์อบรมผู้ฝึกสอน" groups={visible.map((g) => ({ title: g.title, items: g.items.map((i) => ({ ...i, active: i.href === activeHref })) }))} />
      <ManageExits site="/coach-center" email={email} roleLabel={role === "ADMIN" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
