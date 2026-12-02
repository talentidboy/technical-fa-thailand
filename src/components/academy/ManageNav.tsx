"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { AcademyLogo } from "@/components/brand/SectionLogos";
import { usePathname } from "next/navigation";
import { BadgeCheck, Building2, FileCheck2, History, LayoutDashboard } from "lucide-react";
import { HubLink } from "@/components/admin/HubLink";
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

// เมนูหลักของหน้าจัดการ: แถบซ้ายแบบเดียวกับระบบจัดการทุกหมวด — มือถือเป็นแถบบน + เมนูลิ้นชัก (มีลิงก์กลับหน้าเลือกระบบและทางออกครบ)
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
        <HubLink />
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
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                active ? "bg-white text-[#0b1220]" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className={`h-4.5 w-4.5 flex-none ${active ? "text-[#1e96dc]" : "text-white/45"}`} />
              <span className="flex-1">{label}</span>
              {n > 0 && <span className="rounded-full bg-[#ffd426] px-1.5 py-0.5 text-[11px] font-bold leading-none text-[#0b1220]">{n}</span>}
            </Link>
          );
        })}
      </nav>
      <ManageExits site="/academies" email={email} roleLabel={isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
    </SidebarShell>
  );
}
