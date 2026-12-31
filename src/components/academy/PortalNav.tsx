"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LayoutDashboard, Building2, Users, Shirt, FileCheck2, Bell } from "lucide-react";
import { markNoticesRead } from "@/app/academies/portal/actions";
import { GuideButton } from "@/components/academy/AcademyWelcome";

const HOME = "/academies/portal";
const APPLICATIONS = "/academies/portal/applications";
const NOTICES = "/academies/portal/notices";

// หน้าย่อยที่รวมอยู่ใน "ภาพรวม" — เข้าจากการ์ดในหน้าภาพรวม และสลับกันได้จากแถบย่อยเมื่ออยู่ในหน้าเหล่านี้
const SECTIONS = [
  { href: "/academies/portal/profile", label: "ข้อมูลอคาเดมี", icon: Building2 },
  { href: "/academies/portal/staff", label: "บุคลากร", icon: Users },
  { href: "/academies/portal/teams", label: "ทีมและผู้เล่น", icon: Shirt },
];

// เมนูพอร์ทัลอคาเดมี: ภาพรวม · Academy Licensing (ใบสมัคร) · ขวาสุด: คำแนะนำ + การแจ้งเตือน (ปุ่มเหลืองเด่น)
// มือถือเลื่อนแนวนอนได้และเลื่อนเมนูที่เปิดอยู่มาให้เห็นเอง
export function PortalNav({ unread }: { unread: number }) {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && bar.current) bar.current.scrollTo({ left: el.offsetLeft - (bar.current.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [path]);
  const inSection = SECTIONS.some((s) => path.startsWith(s.href));
  const links = [
    { href: HOME, label: "ภาพรวม", icon: LayoutDashboard, active: path === HOME || inSection },
    { href: APPLICATIONS, label: "Academy Licensing", icon: FileCheck2, active: path.startsWith(APPLICATIONS) },
  ];
  const onNotices = path.startsWith(NOTICES);
  return (
    <nav aria-label="เมนูพอร์ทัล" className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 sm:px-6">
      <div ref={bar} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto scrollbar-none">
        {links.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex flex-none items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
              active ? "bg-[#0b1220] text-white" : "text-slate-600 hover:bg-[#e6f3fc] hover:text-[#0b1220]"
            }`}
          >
            <Icon className="h-4 w-4" style={{ color: active ? "#ffd426" : "#1e96dc" }} />
            {label}
          </Link>
        ))}
      </div>
      <div className="flex flex-none items-center gap-2 border-l border-slate-200 pl-2">
        <GuideButton labelClassName="hidden sm:inline" className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold text-[#0b6cb0] ring-1 ring-[#9fd0f0] hover:bg-[#e6f3fc] sm:px-3" />
        <Link
          href={NOTICES}
          aria-label={unread > 0 ? `การแจ้งเตือน ${unread} รายการใหม่` : "การแจ้งเตือน"}
          aria-current={onNotices ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold shadow-[0_3px_0_#0b1220] ${onNotices ? "bg-[#0b1220] text-white" : "bg-[#ffd426] text-[#0b1220] hover:bg-[#ffe066]"}`}
        >
          <Bell className={`h-4 w-4 ${onNotices ? "text-[#ffd426]" : ""}`} />
          <span className="hidden sm:inline">การแจ้งเตือน</span>
          {unread > 0 && <span className="rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{unread}</span>}
        </Link>
      </div>
      </div>
      {inSection && (
        <div className="border-t border-slate-100">
          <div className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-4 scrollbar-none sm:px-6">
            {SECTIONS.map(({ href, label, icon: Icon }) => {
              const active = path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex flex-none items-center gap-1.5 border-b-2 py-2.5 text-sm font-semibold ${active ? "border-[#1e96dc] text-[#0b1220]" : "border-transparent text-slate-500 hover:text-[#0b1220]"}`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-[#1e96dc]" : ""}`} />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}

// เปิดหน้าการแจ้งเตือนแล้ว = อ่านแล้ว (ทำหลังแสดงผล ให้ยังเห็นว่ารายการไหนใหม่)
export function MarkNoticesRead({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (hasUnread) void markNoticesRead();
  }, [hasUnread]);
  return null;
}
