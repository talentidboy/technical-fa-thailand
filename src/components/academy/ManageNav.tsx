"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BadgeCheck, Building2, FileCheck2, History, LayoutDashboard, UserCheck } from "lucide-react";

type Counts = { applications: number; accounts: number; expiring: number };

// สีไอคอนแต่ละเมนู (แบบเมนูพอร์ทัลอคาเดมี)
const ITEMS = [
  { href: "/academies/manage", label: "ภาพรวม", icon: LayoutDashboard, color: "#1e96dc", exact: true },
  { href: "/academies/manage/academies", label: "อคาเดมี", icon: Building2, color: "#0d9488" },
  { href: "/academies/manage/licences", label: "ใบอนุญาต", icon: BadgeCheck, color: "#8b5cf6", count: "expiring" as const },
  { href: "/academies/manage/accounts", label: "บัญชีอคาเดมี", icon: UserCheck, color: "#10b981", count: "accounts" as const },
  { href: "/academies/manage/activity", label: "บันทึกการแก้ไข", icon: History, color: "#f97316" },
];
const APPS = "/academies/manage/applications";

// เมนูหน้าจัดการ: ปุ่มเม็ดยาแบบพอร์ทัล · หน้าที่เปิดอยู่เป็นสีกรมท่า · มือถือเลื่อนแนวนอน
// ขวาสุดแยกไว้: ปุ่ม "ใบสมัคร" สีเหลืองเด่น (งานหลักของสมาคมฯ = ตรวจใบสมัคร) พร้อมจำนวนที่รอตรวจ
export function ManageNav({ counts }: { counts: Counts }) {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && bar.current) bar.current.scrollTo({ left: el.offsetLeft - (bar.current.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [path]);
  // หน้ารายละเอียดอคาเดมี /academies/manage/123 นับเป็นเมนู "อคาเดมี"
  const isActive = (href: string, exact?: boolean) =>
    exact ? path === href : path.startsWith(href) || (href === "/academies/manage/academies" && /^\/academies\/manage\/\d+/.test(path));
  const appsOn = path.startsWith(APPS);

  return (
    <nav aria-label="เมนูจัดการ" className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 sm:px-6">
        <div ref={bar} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {ITEMS.map(({ href, label, icon: Icon, color, exact, count }) => {
            const active = isActive(href, exact);
            const n = count ? counts[count] : 0;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex flex-none items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active ? "bg-[#0b1220] text-white" : "text-slate-600 hover:bg-[#e6f3fc] hover:text-[#0b1220]"
                }`}
              >
                <Icon className="h-4 w-4" style={{ color: active ? "#ffd426" : color }} />
                {label}
                {n > 0 && <span className="rounded-full bg-[#ffd426] px-1.5 text-[11px] font-bold text-[#0b1220]">{n}</span>}
              </Link>
            );
          })}
        </div>
        <div className="flex flex-none items-center border-l border-slate-200 pl-2">
          <Link
            href={APPS}
            aria-current={appsOn ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold shadow-[0_3px_0_#0b1220] transition-transform hover:-translate-y-px ${
              appsOn ? "bg-[#0b1220] text-white" : "bg-[#ffd426] text-[#0b1220]"
            }`}
          >
            <FileCheck2 className={`h-4 w-4 ${appsOn ? "text-[#ffd426]" : ""}`} />
            ใบสมัคร
            {counts.applications > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{counts.applications}</span>}
          </Link>
        </div>
      </div>
    </nav>
  );
}
