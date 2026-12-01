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

// สีไอคอนประจำเมนู (ตรงกับการ์ดงานในหน้าภาพรวม)
const ITEMS = [
  { href: "/academies/manage", label: "ภาพรวม", hint: "วันนี้ต้องทำอะไร", icon: LayoutDashboard, exact: true, color: "#7cc4f0" },
  { href: "/academies/manage/academies", label: "อคาเดมี", hint: "ค้นหา ดู แก้ไขข้อมูล เพิ่มใหม่", icon: Building2, color: "#5eead4" },
  { href: "/academies/manage/licences", label: "ใบอนุญาต", hint: "ดูวันหมดอายุ ต่ออายุ", icon: BadgeCheck, count: "expiring" as const, color: "#fcd34d" },
  { href: "/academies/manage/applications", label: "ใบสมัคร", hint: "ตรวจเอกสารที่อคาเดมีส่งมา", icon: FileCheck2, count: "applications" as const, color: "#93c5fd" },
  { href: "/academies/manage/accounts", label: "บัญชีอคาเดมี", hint: "อนุมัติ สร้างบัญชี ตั้งรหัสผ่าน", icon: UserCheck, count: "accounts" as const, color: "#c4b5fd" },
  { href: "/academies/manage/activity", label: "บันทึกการแก้ไข", hint: "ใครทำอะไร เมื่อไร", icon: History, color: "#cbd5e1" },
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
      <nav aria-label="เมนูจัดการ" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ITEMS.map(({ href, label, hint, icon: Icon, exact, count, color }) => {
          const active = isActive(href, exact);
          const n = count ? counts[count] : 0;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                active ? "bg-[#1e96dc] text-white shadow-[0_6px_16px_-8px_#1e96dc]" : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-[1.1rem] w-[1.1rem] flex-none" style={active ? undefined : { color }} />
              <span className="flex-1 leading-tight">
                {label}
                <span className={`mt-0.5 block text-[11px] font-normal ${active ? "text-white/85" : "text-white/50"}`}>{hint}</span>
              </span>
              {n > 0 && <span className="rounded-full bg-[#ffd426] px-2 text-[11px] font-bold text-[#0b1220]">{n}</span>}
            </Link>
          );
        })}
      </nav>
      <ManageExits site="/academies" email={email} roleLabel={isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
