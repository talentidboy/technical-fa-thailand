"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Binoculars, CalendarRange, ClipboardCheck, Gauge, LayoutGrid, Menu, ScanLine, Star, Users, X } from "lucide-react";
import { talentFont } from "@/components/typefaces/talent";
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

  const nav = (
    <nav className="space-y-1 text-sm">
      <p className="px-3 pb-1 pt-2 text-[10px] font-bold tracking-[0.18em] text-[#737d82]">ADMIN WORKSPACE</p>
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          onClick={() => setOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${active(n.href, n.exact) && !(n.href.endsWith("/events") && eventBase) ? "bg-[#302b19] text-[#f2c62e]" : "text-[#b9c0c3] hover:bg-[#1f2326] hover:text-white"}`}
        >
          <n.icon className="h-4 w-4" />
          {n.label}
        </Link>
      ))}
      {eventBase && (
        <>
          <p className="px-3 pb-1 pt-4 text-[10px] font-bold tracking-[0.18em] text-[#737d82]">อีเวนต์นี้</p>
          {WORK.map((w) => (
            <Link key={w.tab} href={`${eventBase}?tab=${w.tab}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#b9c0c3] transition-colors hover:bg-[#1f2326] hover:text-white">
              <w.icon className="h-4 w-4" />
              {w.label}
            </Link>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="min-h-svh bg-[#0d0f10] text-[#f5f5f1] print:block print:bg-white print:text-black lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-4 border-r border-[#343a3e] bg-[#131617] px-3 py-5 print:hidden lg:flex">
        <Link href="/talent-id/manage" className="border-b border-[#343a3e] px-3 pb-4">
          <span className={`${talentFont.className} block text-2xl font-bold tracking-[0.12em] text-[#f2c62e]`}>TALENT ID</span>
          <span className="block text-[9px] tracking-[0.18em] text-[#9aa2a7]">PLAYER DEVELOPMENT PLATFORM</span>
        </Link>
        {nav}
        <div className="mt-auto space-y-2 border-t border-[#343a3e] px-3 pt-3 text-[11px] text-[#9aa2a7]">
          <p className="truncate">{email}</p>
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
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#343a3e] bg-[#121516]/95 px-4 py-3 backdrop-blur print:hidden sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="เมนู" className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#202427] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <p className={`${talentFont.className} text-[11px] font-semibold tracking-[0.18em] text-[#9aa2a7]`}>TALENT IDENTIFICATION PLATFORM</p>
          </div>
          {/* สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้) */}
          <div role="radiogroup" aria-label="ฐานข้อมูล" className={`flex gap-1 rounded-xl bg-[#252a2d] p-1 ${pending ? "opacity-60" : ""}`}>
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
                className={`rounded-lg px-3.5 py-1.5 text-sm font-bold transition-colors ${gender === g ? "bg-[#f2c62e] text-[#171717]" : "text-[#aeb6b9] hover:text-white"}`}
              >
                {g === "M" ? "♂ ชาย" : "♀ หญิง"}
              </button>
            ))}
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 print:max-w-none print:p-0 sm:px-6 sm:py-8">{children}</main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-72 overflow-y-auto bg-[#131617] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className={`${talentFont.className} text-xl font-bold tracking-[0.12em] text-[#f2c62e]`}>TALENT ID</span>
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
