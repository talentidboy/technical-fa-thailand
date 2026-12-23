"use client";

import { usePathname } from "next/navigation";
import { BadgeCheck, Building2, FileCheck2, History, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AdminMenu, MenuBrand } from "@/components/admin/AdminMenu";
import { ManageExits } from "@/components/admin/ManageExits";
import { SidebarShell } from "@/components/admin/SidebarShell";

type Counts = { applications: number; accounts: number; expiring: number };

// บัญชีผู้ดูแลอยู่ในหน้าของแต่ละอคาเดมี (แท็บ "บัญชีผู้ดูแล") — คำขอสิทธิ์ที่รออนุมัตินับไว้ที่ "ภาพรวม" (อยู่ในคิวงาน)
const ITEMS = [
  { href: "/academies/manage", label: "ภาพรวม", icon: LayoutDashboard, exact: true, count: "accounts" as const },
  { href: "/academies/manage/academies", label: "อคาเดมี", icon: Building2 },
  { href: "/academies/manage/licences", label: "ใบอนุญาต", icon: BadgeCheck, count: "expiring" as const },
  { href: "/academies/manage/applications", label: "ใบสมัคร", icon: FileCheck2, count: "applications" as const },
  { href: "/academies/manage/activity", label: "บันทึกการแก้ไข", icon: History },
];

// เมนูของ Academy Licensing — แถบซ้ายแบบเดียวกับระบบจัดการทุกหมวด
export function ManageNav({ counts, email, isAdmin }: { counts: Counts; email: string; isAdmin: boolean }) {
  const path = usePathname();
  // หน้ารายละเอียดอคาเดมี /academies/manage/123 นับเป็นเมนู "อคาเดมี"
  const isActive = (href: string, exact?: boolean) =>
    exact ? path === href : path.startsWith(href) || (href === "/academies/manage/academies" && /^\/academies\/manage\/\d+/.test(path));

  return (
    <SidebarShell brand={<MenuBrand href="/academies/manage" title="Academy Licensing" logo={<BrandLogo tone="navy" className="h-9" />} />} dot={counts.applications + counts.accounts > 0}>
      <AdminMenu
        label="เมนูจัดการ"
        groups={[{ items: ITEMS.map(({ exact, count, ...it }) => ({ ...it, active: isActive(it.href, exact), badge: count ? counts[count] : 0 })) }]}
      />
      <ManageExits site="/academies" email={email} roleLabel={isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
