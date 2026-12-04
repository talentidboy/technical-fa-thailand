"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Binoculars, CalendarRange, ClipboardCheck, Gauge, LayoutGrid, Menu, ScanLine, Star, Users, X } from "lucide-react";
import { talentFont } from "@/components/typefaces/talent";
import { Emblem } from "./TidUi";
import { setAdminGender } from "@/app/talent-id/manage/actions";

// แถบเมนูฝั่งเจ้าหน้าที่ (แบบต้นแบบ V9): แถบซ้าย · หัวหน้าพร้อมสวิตช์ ชาย/หญิง · เมนูมือถือ
const NAV = [
  { href: "/talent-id/manage", label: "ภาพรวม", icon: Gauge, exact: true },
  { href: "/talent-id/manage/events", label: "อีเวนต์ทั้งหมด", icon: CalendarRange },
  { href: "/talent-id/manage/players", label: "ฐานข้อมูลนักกีฬา", icon: Users },
  { href: "/talent-id/manage/scouts", label: "สเกาต์", icon: Binoculars },
];
const WORK = [
  { tab: "entries", label: "ผู้สมัคร / เรียกตัว", icon: ClipboardCheck },
  { tab: "teams", label: "จัดทีม · พิมพ์ใบรายชื่อ", icon: LayoutGrid },
  { tab: "checkin", label: "ลงทะเบียนหน้างาน", icon: ScanLine },
  { tab: "scout", label: "ประเมิน Scout", icon: Star },
];

export function AdminChrome({ gender, email, children }: { gender: "M" | "F"; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const eventBase = path.match(/^\/talent-id\/manage\/events\/\d+/)?.[0];
  const active = (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(`${href}/`));

  const item = (on: boolean) =>
    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${on ? "bg-linear-to-r from-[#f2c62e]/[0.16] to-transparent font-semibold text-white" : "text-[#a9b1b4] hover:bg-white/[0.04] hover:text-white"}`;
  const icon = (on: boolean) => `grid h-8 w-8 flex-none place-items-center rounded-lg transition-colors ${on ? "bg-[#f2c62e] text-[#151515] shadow-[0_6px_18px_-6px_rgb(242_198_46/0.8)]" : "bg-white/[0.05] text-[#9aa2a7] group-hover:text-[#f2c62e]"}`;
  const nav = (
    <nav className="space-y-1 text-sm">
      <p className={`${talentFont.className} px-3 pb-2 pt-2 text-[10px] font-bold tracking-[0.24em] text-[#5f686d]`}>ADMIN WORKSPACE</p>
      {NAV.map((n) => {
        const on = active(n.href, n.exact) && !(n.href.endsWith("/events") && !!eventBase);
        return (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={item(on)}>
            {on && <span aria-hidden className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-[#f2c62e]" />}
            <span className={icon(on)}>
              <n.icon className="h-4 w-4" />
            </span>
            {n.label}
          </Link>
        );
      })}
      {eventBase && (
        <>
          <p className={`${talentFont.className} px-3 pb-2 pt-5 text-[10px] font-bold tracking-[0.24em] text-[#5f686d]`}>EVENT WORKSPACE</p>
          {WORK.map((w) => (
            <Link key={w.tab} href={`${eventBase}?tab=${w.tab}`} onClick={() => setOpen(false)} className={item(false)}>
              <span className={icon(false)}>
                <w.icon className="h-4 w-4" />
              </span>
              {w.label}
            </Link>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="min-h-svh bg-[#08090a] bg-[radial-gradient(ellipse_at_60%_-10%,rgb(242_198_46/0.09),transparent_45%)] text-[#f5f5f1] print:block print:bg-white print:bg-none print:text-black lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-5 overflow-y-auto border-r border-white/[0.06] bg-linear-to-b from-[#121516] to-[#0a0b0c] px-3 py-5 print:hidden lg:flex">
        <Link href="/talent-id/manage" className="group flex items-center gap-3 border-b border-white/[0.06] px-3 pb-5">
          <Emblem className="h-11 w-11 transition-transform duration-500 group-hover:rotate-[30deg]" />
          <span className="leading-none">
            <span className={`${talentFont.className} block text-xl font-bold tracking-[0.14em]`}>TALENT ID</span>
            <span className="mt-1 block text-[9px] font-semibold tracking-[0.2em] text-[#f2c62e]">DEVELOPMENT PLATFORM</span>
          </span>
        </Link>
        {nav}
        <div className="mt-auto space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] text-[#9aa2a7]">
          <p className="flex items-center gap-2 truncate">
            <span className={`${talentFont.className} grid h-7 w-7 flex-none place-items-center rounded-full bg-[#f2c62e]/15 text-xs font-bold text-[#f2c62e]`}>{email.slice(0, 1).toUpperCase()}</span>
            <span className="truncate">{email}</span>
          </p>
          <div className="flex gap-3">
            <Link href="/talent-id" className="hover:text-white">
              หน้าสาธารณะ
            </Link>
            <Link href="/admin" className="hover:text-white">
              ระบบจัดการอื่น
            </Link>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-[#08090a]/75 px-4 py-3 backdrop-blur-xl print:hidden sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="เมนู" className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#202427] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <p className={`${talentFont.className} flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-[#9aa2a7]`}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#67d39b] shadow-[0_0_10px_#67d39b]" />
              TALENT IDENTIFICATION PLATFORM
            </p>
          </div>
          {/* สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้) */}
          <div role="radiogroup" aria-label="ฐานข้อมูล" className={`relative grid grid-cols-2 rounded-xl border border-white/[0.08] bg-[#121516] p-1 ${pending ? "opacity-60" : ""}`}>
            <span aria-hidden className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-lg bg-linear-to-b from-[#ffd84a] to-[#e9b913] shadow-[0_6px_18px_-6px_rgb(242_198_46/0.8)] transition-transform duration-300 ease-out ${gender === "F" ? "translate-x-[calc(100%+0px)]" : "translate-x-0"}`} style={{ left: 4 }} />
            {(["M", "F"] as const).map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={gender === g}
                onClick={() =>
                  start(async () => {
                    await setAdminGender(g);
                    router.refresh();
                  })
                }
                className={`relative rounded-lg px-4 py-1.5 text-sm font-bold transition-colors ${gender === g ? "text-[#151515]" : "text-[#aeb6b9] hover:text-white"}`}
              >
                {g === "M" ? "♂ ชาย" : "♀ หญิง"}
              </button>
            ))}
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 print:max-w-none print:p-0 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-72 overflow-y-auto bg-[#0f1112] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2.5">
                <Emblem className="h-9 w-9" />
                <span className={`${talentFont.className} text-lg font-bold tracking-[0.14em]`}>TALENT ID</span>
              </span>
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#202427]">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
          </div>
        </div>
      )}
    </div>
  );
}
