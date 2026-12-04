"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, type LucideIcon } from "lucide-react";
import { talentFont } from "@/components/typefaces/talent";
import "./tid-dark.css";
import { thaiTrack } from "@/lib/thai-tracking";

// โครงหน้าของ Talent ID (ต้นแบบ v9): แถบซ้าย 246px (แบรนด์ · กลุ่มเมนู · ท้ายแถบ) · แถบบน (เส้นทาง · ชื่อหน้า · เครื่องมือ) · เนื้อหา
// ใช้ร่วมกันทั้งฝั่งเจ้าหน้าที่ (ADMIN WORKSPACE) · นักกีฬา (PLAYER PORTAL) · สเกาต์ (SCOUT WORKSPACE) · จอเล็กใช้ลิ้นชักเมนู
export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: React.ReactNode; active?: boolean };
export type NavSection = { label: string; items: NavItem[] };

export function Shell({ sections, title, crumb = "TALENT IDENTIFICATION PLATFORM", tools, foot, children }: { sections: NavSection[]; title: string; crumb?: string; tools?: React.ReactNode; foot?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="text-sm">
      {sections.map((s) => (
        <div key={s.label}>
          <p className={`mb-[5px] mt-2 px-[11px] text-[10px] ${thaiTrack(s.label, "tracking-[0.15em]")} text-[#737d82]`}>{s.label}</p>
          {s.items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              onClick={() => setOpen(false)}
              aria-current={i.active ? "page" : undefined}
              className={`my-0.5 flex w-full items-center gap-[11px] rounded-[9px] px-3 py-[11px] text-left transition-colors ${i.active ? "bg-[#302b19] text-[#f2c62e]" : "text-[#b9c0c3] hover:bg-[#302b19] hover:text-[#f2c62e]"}`}
            >
              <i.icon aria-hidden className="h-[17px] w-[18px] flex-none" />
              <span className="min-w-0 flex-1 truncate">{i.label}</span>
              {i.badge}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
  const brand = (
    <Link href={sections[0]?.items[0]?.href ?? "/talent-id"} className="block border-b border-[#343a3e] px-2.5 pb-4 pt-[3px]">
      <strong className={`${talentFont.className} block text-[25px] font-bold leading-none tracking-[0.08em] text-[#f2c62e]`}>TALENT ID</strong>
      <small className="mt-1.5 block text-[9px] tracking-[0.15em] text-[#9aa2a7]">PLAYER DEVELOPMENT PLATFORM</small>
    </Link>
  );

  return (
    <div className="tid-dark min-h-svh bg-[#0d0f10] text-[#f5f5f1] print:block print:bg-white print:text-black lg:grid lg:grid-cols-[246px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-5 overflow-y-auto border-r border-[#343a3e] bg-[#131617] px-[15px] py-[22px] print:hidden lg:flex">
        {brand}
        {nav}
        {foot && <div className="mt-auto border-t border-[#343a3e] px-2.5 pt-[13px] text-[10px] leading-relaxed text-[#9aa2a7]">{foot}</div>}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-[#343a3e] bg-[#121516] px-4 py-3 print:hidden sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="เมนู" className="flex h-10 w-10 flex-none items-center justify-center rounded-[9px] border border-[#343a3e] bg-[#202427] text-[#f2c62e] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className={`truncate text-[10px] ${thaiTrack(crumb, "tracking-[0.15em]")} text-[#9aa2a7]`}>{crumb}</p>
              <h1 className="mt-0.5 truncate text-xl font-bold">{title}</h1>
            </div>
          </div>
          {tools && <div className="flex flex-wrap items-center gap-2.5">{tools}</div>}
        </header>
        <main className="mx-auto max-w-[1500px] px-4 py-5 print:max-w-none print:p-0 sm:p-[26px]">{children}</main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <div className="flex h-full w-72 flex-col gap-5 overflow-y-auto border-r border-[#343a3e] bg-[#131617] px-[15px] py-[22px]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">{brand}</div>
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-[#202427] text-[#b9c0c3]">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            {foot && <div className="mt-auto border-t border-[#343a3e] px-2.5 pt-[13px] text-[10px] leading-relaxed text-[#9aa2a7]">{foot}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// สวิตช์แบบปุ่มคู่ (ต้นแบบ .role-switch / .gender-switch)
export const seg = {
  wrap: "flex gap-[3px] rounded-[10px] bg-[#252a2d] p-1",
  item: (on: boolean) => `rounded-[7px] px-[13px] py-2 text-xs font-bold transition-colors ${on ? "bg-[#f2c62e] text-[#171717]" : "text-[#aeb6b9] hover:text-[#f5f5f1]"}`,
};

// เลือกเมนูที่ตรงกับ path ยาวที่สุด (หน้าย่อยที่ไม่มีในเมนู เช่น /events/12 → เมนูอีเวนต์)
export function pickActive<T extends { href: string; exact?: boolean }>(items: T[], path: string) {
  const hit = items.filter((i) => {
    const base = i.href.split("?")[0];
    return i.exact ? path === base : path === base || path.startsWith(`${base}/`);
  });
  return hit.sort((a, b) => b.href.length - a.href.length)[0];
}
