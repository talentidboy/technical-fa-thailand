"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, type LucideIcon } from "lucide-react";
import { talentFont } from "@/components/typefaces/talent";
import "./tid-theme.css";
import { thaiTrack } from "@/lib/thai-tracking";

// โครงหน้าของ Talent ID: แถบซ้าย 240px (แบรนด์ · กลุ่มเมนู · ท้ายแถบ) · แถบบนบาง (เครื่องมือ; ชื่อหน้าโชว์เฉพาะจอเล็ก เพราะหัวหน้าในเนื้อหาบอกอยู่แล้ว) · เนื้อหา
// ใช้ร่วมกันทั้งฝั่งเจ้าหน้าที่ (ADMIN WORKSPACE) · นักกีฬา (PLAYER PORTAL) · สเกาต์ (SCOUT WORKSPACE) · จอเล็กใช้ลิ้นชักเมนู
export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: React.ReactNode; active?: boolean };
export type NavSection = { label: string; items: NavItem[] };
// แท็บที่มี onClick = ปุ่ม (เช่น เปิด QR เด้งขึ้น) แทนลิงก์
export type Tab = { href: string; label: string; icon: LucideIcon; active?: boolean; onClick?: () => void };

// theme: light = พื้นขาว (ทุกฝั่งใช้อยู่) · dark = ดำ-ทอง (เก็บไว้เผื่อสลับกลับ)
// tabs = แถบล่างบนโทรศัพท์ (เมนูที่ใช้บ่อย + ปุ่มเปิดเมนูทั้งหมด) — นิ้วโป้งกดถึงง่ายกว่าเมนูมุมบน
export function Shell({
  sections,
  title,
  tools,
  foot,
  tabs,
  theme = "light",
  children,
}: {
  sections: NavSection[];
  title: string;
  tools?: React.ReactNode;
  foot?: React.ReactNode;
  tabs?: Tab[];
  theme?: "dark" | "light";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="space-y-5 text-sm">
      {sections.map((s, k) => (
        <div key={s.label || k}>
          {s.label && <p className={`mb-1.5 px-3 text-xs ${thaiTrack(s.label, "tracking-[0.12em]")} text-tid-faint`}>{s.label}</p>}
          {s.items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              onClick={() => setOpen(false)}
              aria-current={i.active ? "page" : undefined}
              className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left transition-colors ${i.active ? "bg-tid-active font-semibold text-tid-text" : "text-tid-text-3 hover:bg-tid-hover hover:text-tid-text"}`}
            >
              <i.icon aria-hidden className={`h-4 w-4 flex-none ${i.active ? "text-tid-gold-ink" : ""}`} />
              <span className="min-w-0 flex-1 truncate">{i.label}</span>
              {i.badge}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
  const brand = (
    <Link href={sections[0]?.items[0]?.href ?? "/talent-id"} className="block px-3 pt-1">
      <strong className={`${talentFont.className} block text-[22px] font-bold leading-none tracking-[0.06em] text-tid-gold-ink`}>TALENT ID</strong>
    </Link>
  );

  return (
    <div className={`tid-${theme} min-h-svh bg-tid-bg text-tid-text print:block print:bg-white print:text-black lg:grid lg:grid-cols-[240px_minmax(0,1fr)]`}>
      <aside className="sticky top-0 hidden h-svh flex-col gap-7 overflow-y-auto border-r border-tid-line-soft bg-tid-side px-3 py-6 print:hidden lg:flex">
        {brand}
        {nav}
        {foot && <div className="mt-auto border-t border-tid-line-soft px-3 pt-4 text-xs leading-relaxed text-tid-dim">{foot}</div>}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-tid-line-soft bg-tid-bg px-4 py-2.5 print:hidden sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="เมนู"
              className={`h-11 w-11 flex-none items-center justify-center rounded-lg border border-tid-line text-tid-text lg:hidden ${tabs ? "hidden" : "flex"}`}
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-semibold lg:sr-only">{title}</h1>
          </div>
          {tools && <div className="ml-auto flex flex-wrap items-center gap-3">{tools}</div>}
        </header>
        <main className={`mx-auto max-w-[1400px] px-4 py-6 print:max-w-none print:p-0 sm:px-8 sm:py-8 ${tabs ? "pb-28 lg:pb-8" : ""}`}>{children}</main>
      </div>
      {tabs && (
        <nav
          aria-label="เมนูลัด"
          className="fixed inset-x-0 bottom-0 z-40 grid border-t border-tid-line-soft bg-tid-bg pb-[env(safe-area-inset-bottom)] print:hidden lg:hidden"
          style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}
        >
          {tabs.map((t) => {
            const cls = `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs ${t.active ? "font-semibold text-tid-text" : "text-tid-dim"}`;
            const inner = (
              <>
                <t.icon aria-hidden className={`h-5 w-5 ${t.active ? "text-tid-gold-ink" : ""}`} />
                <span className="max-w-full truncate">{t.label}</span>
              </>
            );
            return t.onClick ? (
              <button key={t.label} type="button" onClick={t.onClick} className={cls}>
                {inner}
              </button>
            ) : (
              <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined} className={cls}>
                {inner}
              </Link>
            );
          })}
          <button type="button" onClick={() => setOpen(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs text-tid-dim">
            <Menu aria-hidden className="h-5 w-5" />
            เมนู
          </button>
        </nav>
      )}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <div className="flex h-full w-72 flex-col gap-7 overflow-y-auto border-r border-tid-line-soft bg-tid-side px-3 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">{brand}</div>
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="flex h-11 w-11 flex-none items-center justify-center rounded-lg text-tid-text-3 hover:bg-tid-active">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            {foot && <div className="mt-auto border-t border-tid-line-soft px-3 pt-4 text-xs leading-relaxed text-tid-dim">{foot}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// สวิตช์แบบปุ่มคู่ (ต้นแบบ .role-switch / .gender-switch)
export const seg = {
  wrap: "flex rounded-lg border border-tid-line p-0.5",
  item: (on: boolean) => `inline-flex min-h-10 items-center rounded-md px-3.5 text-sm transition-colors ${on ? "bg-tid-text font-semibold text-tid-bg" : "text-tid-muted hover:text-tid-text"}`,
};

// เลือกเมนูที่ตรงกับ path ยาวที่สุด (หน้าย่อยที่ไม่มีในเมนู เช่น /events/12 → เมนูอีเวนต์)
export function pickActive<T extends { href: string; exact?: boolean }>(items: T[], path: string) {
  const hit = items.filter((i) => {
    const base = i.href.split("?")[0];
    return i.exact ? path === base : path === base || path.startsWith(`${base}/`);
  });
  return hit.sort((a, b) => b.href.length - a.href.length)[0];
}
