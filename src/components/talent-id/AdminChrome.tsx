"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Binoculars, CalendarRange, ClipboardCheck, Gauge, LayoutGrid, Menu, ScanLine, Star, Users, X } from "lucide-react";
import { talentFont } from "@/components/typefaces/talent";
import { setAdminGender } from "@/app/talent-id/manage/actions";
import { Emblem } from "./TidUi";

// โครงฝั่งเจ้าหน้าที่: แถบซ้ายเทาเข้ม (เมนูที่เลือก = เหลือง) · หัวหน้าขาวพร้อมสวิตช์ ชาย/หญิง · เนื้อหาพื้นขาว · เมนูมือถือ
const NAV = [
  { href: "/talent-id/manage", label: "ภาพรวม", icon: Gauge, exact: true },
  { href: "/talent-id/manage/events", label: "อีเวนต์ทั้งหมด", icon: CalendarRange },
  { href: "/talent-id/manage/players", label: "ฐานข้อมูลนักกีฬา", icon: Users },
  { href: "/talent-id/manage/scouts", label: "สเกาต์", icon: Binoculars },
];
const WORK = [
  { tab: "entries", label: "ผู้สมัคร / เรียกตัว", icon: ClipboardCheck },
  { tab: "teams", label: "จัดทีม · พิมพ์", icon: LayoutGrid },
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
  const item = (on: boolean) => `flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${on ? "bg-[#f2c62e] font-semibold text-[#1f2328]" : "text-white/75 hover:bg-white/[0.07] hover:text-white"}`;

  const nav = (
    <nav className="space-y-1 text-sm">
      <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold text-white/45">เมนู</p>
      {NAV.map((n) => {
        const on = active(n.href, n.exact) && !(n.href.endsWith("/events") && !!eventBase);
        return (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={item(on)}>
            <n.icon className="h-4 w-4" />
            {n.label}
          </Link>
        );
      })}
      {eventBase && (
        <>
          <p className="px-3 pb-1.5 pt-5 text-[11px] font-semibold text-white/45">อีเวนต์นี้</p>
          {WORK.map((w) => (
            <Link key={w.tab} href={`${eventBase}?tab=${w.tab}`} onClick={() => setOpen(false)} className={item(false)}>
              <w.icon className="h-4 w-4" />
              {w.label}
            </Link>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="min-h-svh bg-[#f6f7f8] text-[#1f2328] print:block print:bg-white print:text-black lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-4 overflow-y-auto bg-[#23272b] px-3 py-5 text-white print:hidden lg:flex">
        <Link href="/talent-id/manage" className="flex items-center gap-2.5 border-b border-white/10 px-3 pb-4">
          <Emblem className="h-10 w-10" />
          <span className="leading-none">
            <span className={`${talentFont.className} block text-lg font-bold tracking-[0.14em]`}>TALENT ID</span>
            <span className="mt-1 block text-[10px] text-[#f2c62e]">ระบบจัดการ</span>
          </span>
        </Link>
        {nav}
        <div className="mt-auto space-y-2 border-t border-white/10 px-3 pt-3 text-[11px] text-white/60">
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
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#e3e6ea] bg-white/95 px-4 py-2.5 backdrop-blur print:hidden sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="เมนู" className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#23272b] text-white lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm font-semibold text-[#5b6470]">
              ฐานข้อมูลที่กำลังดู: <span className="text-[#1f2328]">{gender === "M" ? "ชาย" : "หญิง"}</span>
            </p>
          </div>
          {/* สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้) */}
          <div role="radiogroup" aria-label="ฐานข้อมูล" className={`flex gap-1 rounded-xl bg-[#eef0f2] p-1 ${pending ? "opacity-60" : ""}`}>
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
                className={`rounded-lg px-4 py-1.5 text-sm font-bold transition-colors ${gender === g ? "bg-[#23272b] text-[#f2c62e] shadow-sm" : "text-[#5b6470] hover:text-[#1f2328]"}`}
              >
                {g === "M" ? "♂ ชาย" : "♀ หญิง"}
              </button>
            ))}
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 print:max-w-none print:p-0 sm:px-6 sm:py-8">{children}</main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-72 overflow-y-auto bg-[#23272b] p-4 text-white" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2.5">
                <Emblem className="h-9 w-9" />
                <span className={`${talentFont.className} text-lg font-bold tracking-[0.14em]`}>TALENT ID</span>
              </span>
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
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
