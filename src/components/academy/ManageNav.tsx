"use client";

import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
import { AcademyLogo } from "@/components/SectionLogos";
import { usePathname } from "next/navigation";
import { BadgeCheck, Building2, FileCheck2, History, LayoutDashboard, UserCheck } from "lucide-react";
import { AdminSwitcher } from "@/components/admin/AdminSwitcher";
import { ManageExits } from "@/components/admin/ManageExits";
import { SidebarShell } from "@/components/admin/SidebarShell";

type Counts = { applications: number; accounts: number; expiring: number };

const ITEMS = [
  { href: "/academies/manage", label: "ภาพรวม", icon: LayoutDashboard, exact: true },
  { href: "/academies/manage/academies", label: "อคาเดมี", icon: Building2 },
  { href: "/academies/manage/licences", label: "ใบอนุญาต", icon: BadgeCheck, count: "expiring" as const },
  { href: "/academies/manage/applications", label: "ใบสมัคร", icon: FileCheck2, count: "applications" as const },
  { href: "/academies/manage/accounts", label: "บัญชีอคาเดมี", icon: UserCheck, count: "accounts" as const },
  { href: "/academies/manage/activity", label: "บันทึกการแก้ไข", icon: History },
];

// เมนูหลักของหน้าจัดการ: โครงเดียวกับระบบจัดการทุกหมวด — จอใหญ่เป็นแถบซ้าย · มือถือเป็นแถบบน + เมนูลิ้นชัก (มีปุ่มสลับระบบและทางออกครบ)
export function ManageNav({ counts, email, isAdmin }: { counts: Counts; email: string; isAdmin: boolean }) {
  const path = usePathname();
  // หน้ารายละเอียดอคาเดมี /academies/manage/123 นับเป็นเมนู "อคาเดมี"
  const isActive = (href: string, exact?: boolean) =>
    exact ? path === href : path.startsWith(href) || (href === "/academies/manage/academies" && /^\/academies\/manage\/\d+/.test(path));

  const brand = (
    <Link href="/academies/manage" className="flex items-center gap-2.5">
      <BrandLogo tone="white" className="h-8" />
      <span className="leading-tight">
        <AcademyLogo className="h-7" />
        <span className="mt-1 block text-[11px] text-white/60">ระบบจัดการ (สมาคมฯ)</span>
      </span>
    </Link>
  );

  return (
    <SidebarShell brand={brand} bg="#0b1220" accent="#ffd426">
      <div className="flex-none px-3">
        <AdminSwitcher current="academy" isAdmin={isAdmin} wide />
      </div>
      <nav aria-label="เมนูจัดการ" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-1.5 text-[11px] font-semibold text-white/40">เมนู</p>
        {ITEMS.map(({ href, label, icon: Icon, exact, count }) => {
          const active = isActive(href, exact);
          const n = count ? counts[count] : 0;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "bg-white text-[#0b1220]" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className={`h-4.5 w-4.5 flex-none ${active ? "text-[#0b1220]" : "text-white/45"}`} />
              <span className="flex-1">{label}</span>
              {n > 0 && <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold leading-none text-[#0b1220]">{n}</span>}
            </Link>
          );
        })}
      </nav>
      <ManageExits site="/academies" email={email} roleLabel={isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
