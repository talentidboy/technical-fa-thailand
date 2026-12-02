"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUp, ArrowUpRight, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/federation";
import { POPUP, PRIVACY, SECTIONS, THAI_LEAGUE_URL } from "@/lib/fa-home";

export type SearchItem = { title: string; sub: string; href: string; kind: string };

const h = display.className;
const POPUP_KEY = "fa-home-popup-v1";

// เมนูหลัก (หมวดที่เหลืออยู่ในเมนูทั้งหมด) — ทุกหมวดเป็นหน้าของตัวเอง
const NAV = [
  { href: "/", label: "หน้าแรก" },
  { href: "/highlights", label: "ไฮไลต์" },
  { href: "/news", label: "ข่าวสาร" },
  { href: "/competitions", label: "การแข่งขัน" },
  { href: "/jersey", label: "ชุดแข่งขัน" },
  { href: "/about", label: "เกี่ยวกับสมาคม" },
  { href: "/documents", label: "เอกสาร" },
  { href: "/contact", label: "ติดต่อ" },
];
const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

// เปิดหน้าต่างนโยบายคุ้มครองข้อมูลจากที่ไหนก็ได้ในหน้า (เช่น ลิงก์ท้ายเว็บ)
export function PrivacyButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("fa:privacy"))} className={className}>
      นโยบายคุ้มครองข้อมูลส่วนบุคคล
    </button>
  );
}

// หัวเว็บของเว็บสมาคมฯ (ทุกหน้าในกลุ่ม (fa)) — แบบเว็บสมาคมฟุตบอลต่างประเทศ:
// สี: กรมท่า #0C3A5D · ขาว · ทอง #9B8740 (ตัวทองบนพื้นขาวใช้ #7D6B2C · บนพื้นกรมท่าใช้ #CDBB7E ให้อ่านง่าย)
// แถบประกาศด้านบน (ตามไฟล์ร่าง) · แถบน้ำเงินเข้ม (โลโก้ขาว + เมนูตามไฟล์ร่าง + ค้นหา + เมนูทั้งหมด) ติดด้านบนตลอด · ไม่มีลิงก์หมวดย่อยของฝ่ายเทคนิค · เมนูทั้งหมด (drawer) · ค้นหา · ป๊อปอัปประกาศ · นโยบายข้อมูล
export function FaChrome({ search }: { search: SearchItem[] }) {
  const path = usePathname();
  const [showTop, setShowTop] = useState(false);
  const [open, setOpen] = useState<"menu" | "search" | "popup" | "privacy" | null>(null);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))) {
        e.preventDefault();
        setOpen("search");
      }
    };
    const onPrivacy = () => setOpen("privacy");
    const t = window.setTimeout(() => {
      if (!localStorage.getItem(POPUP_KEY)) setOpen((v) => v ?? "popup");
    }, 900);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("fa:privacy", onPrivacy);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("fa:privacy", onPrivacy);
    };
  }, []);

  // ล็อกการเลื่อนหน้าระหว่างเปิดหน้าต่าง
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const close = () => {
    if (open === "popup") localStorage.setItem(POPUP_KEY, "1");
    setOpen(null);
  };

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return search.filter((s) => `${s.title} ${s.sub}`.toLowerCase().includes(term)).slice(0, 12);
  }, [q, search]);

  return (
    <>
      {/* แถบบนสุด: ประกาศจากสมาคมฯ + ทางเข้าเว็บในเครือ */}
      <div className="bg-[#051A2B] text-xs text-white/70">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/highlights" className="flex min-w-0 items-center gap-2 hover:text-white">
            <span className={`${h} flex-none rounded-sm bg-[#9B8740] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#051A2B]`}>Official update</span>
            <span className="truncate">ข่าวสารและประกาศจากสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ</span>
            <ArrowUpRight className="h-3 w-3 flex-none" />
          </Link>
          <span className="hidden flex-none items-center gap-4 md:flex">
            <Link href="/technical" className="hover:text-white hover:underline">
              ฝ่ายเทคนิค
            </Link>
            <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-white hover:underline">
              ไทยลีก <ArrowUpRight className="h-3 w-3" />
            </a>
            <span className={`${h} font-semibold uppercase text-white/45`}>Est. 1916</span>
          </span>
        </div>
      </div>

      {/* แถบหลัก */}
      <header className="sticky top-0 z-40 bg-[#082941] text-white shadow-[0_8px_20px_-14px_rgb(0_0_0/0.6)]">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="flex flex-none items-center gap-3" aria-label="FA Thailand — หน้าแรก">
            <BrandLogo tone="white" className="h-11" priority />
            <span className={`${h} hidden text-[13px] font-bold uppercase italic leading-[1.05] text-white sm:block`}>
              FA Thailand
              <span className="block text-[11px] font-medium not-italic normal-case text-white/65">สมาคมกีฬาฟุตบอลแห่งประเทศไทย</span>
            </span>
          </Link>
          <nav aria-label="เมนูหลัก" className="ml-auto hidden h-full items-stretch xl:flex">
            {NAV.map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`${h} flex items-center border-b-[3px] px-3 pt-[3px] text-[13px] font-semibold uppercase transition-colors ${on ? "border-[#9B8740] text-white" : "border-transparent text-white/70 hover:border-white/30 hover:text-white"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex flex-none items-center gap-1 xl:ml-2">
            <button type="button" onClick={() => setOpen("search")} aria-label="ค้นหา" className="flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10">
              <Search className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => setOpen("menu")} aria-label="เมนูทั้งหมด" className="flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* ===== หน้าต่างซ้อน ===== */}
      {open && <div className="fixed inset-0 z-50 bg-[#082941]/60" onClick={close} aria-hidden />}

      {/* เมนูทั้งหมด */}
      {open === "menu" && (
        <aside role="dialog" aria-modal="true" aria-label="เมนูทั้งหมด" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto bg-white">
          <div className="flex items-center justify-between bg-[#0C3A5D] px-6 py-5 text-white">
            <p className={`${h} text-xl font-bold uppercase italic`}>เมนูทั้งหมด</p>
            <button type="button" onClick={close} aria-label="ปิด" className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
          <ul className="divide-y divide-[#E6E1D3] px-6">
            <li>
              <Link href="/" onClick={close} className="flex items-center justify-between py-4 font-semibold text-[#0C3A5D]">
                หน้าแรก <ArrowRight className="h-4 w-4 text-[#0C3A5D]/40" />
              </Link>
            </li>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <Link href={s.href} onClick={close} aria-current={isActive(path, s.href) ? "page" : undefined} className="flex items-center justify-between py-4 font-semibold text-[#0C3A5D] aria-[current=page]:text-[#7D6B2C]">
                  {s.th}
                  <ArrowRight className="h-4 w-4 text-[#0C3A5D]/40" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto space-y-1 bg-[#F6F4EE] px-6 py-5 text-sm font-semibold text-[#0C3A5D]">
            <Link href="/technical" className="flex items-center justify-between py-1.5 hover:underline">
              ฝ่ายเทคนิค <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-1.5 hover:underline">
              ไทยลีก <ArrowUpRight className="h-4 w-4" />
            </a>
            <button type="button" onClick={() => setOpen("privacy")} className="flex w-full items-center justify-between py-1.5 text-left hover:underline">
              นโยบายคุ้มครองข้อมูลส่วนบุคคล <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}

      {/* ค้นหา */}
      {open === "search" && (
        <div role="dialog" aria-modal="true" aria-label="ค้นหา" className="fixed inset-x-0 top-0 z-50 mx-auto mt-[10vh] w-[min(42rem,calc(100%-2rem))] overflow-hidden rounded-lg bg-white shadow-2xl">
          <div className="flex items-center gap-3 border-b border-[#E6E1D3] px-5">
            <Search className="h-5 w-5 flex-none text-[#0C3A5D]/50" />
            <input
              ref={input}
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาข่าวสาร เอกสาร และหมวดหมู่ของสมาคมฯ"
              className="h-16 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
            />
            <kbd className="flex-none rounded border border-[#E6E1D3] px-1.5 text-[10px] font-bold text-slate-500">ESC</kbd>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {!q.trim() ? (
              <p className="px-5 py-8 text-sm text-slate-500">พิมพ์คำค้นหาเพื่อดูรายการข่าวสารและเอกสารของสมาคมฯ</p>
            ) : results.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">ไม่พบรายการที่ตรงกับ “{q.trim()}”</p>
            ) : (
              <ul className="divide-y divide-[#E6E1D3]">
                {results.map((r) => (
                  <li key={`${r.kind}-${r.href}-${r.title}`}>
                    <a href={r.href} onClick={close} {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-start gap-3 px-5 py-3.5 hover:bg-[#F6F4EE]">
                      <span className={`${h} mt-0.5 w-20 flex-none text-[11px] font-semibold uppercase text-[#7D6B2C]`}>{r.kind}</span>
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug text-[#0C3A5D]">{r.title}</span>
                        <span className="block truncate text-xs text-slate-500">{r.sub}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ป๊อปอัปประกาศ — แสดงครั้งแรกครั้งเดียวต่อเครื่อง */}
      {open === "popup" && (
        <div role="dialog" aria-modal="true" aria-label="ประกาศ" className="fixed left-1/2 top-1/2 z-50 w-[min(30rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg bg-white">
          <div className="flex items-center justify-between bg-[#0C3A5D] px-6 py-4 text-white">
            <p className={`${h} text-sm font-bold uppercase italic`}>ประกาศ</p>
            <button type="button" onClick={close} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6 sm:p-8">
            <p className={`${h} text-2xl font-bold italic leading-snug text-[#0C3A5D]`}>{POPUP.title}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{POPUP.text}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/news" onClick={close} className={`${h} inline-flex h-11 items-center gap-2 rounded-md bg-[#9B8740] px-5 text-sm font-semibold uppercase text-[#051A2B] hover:bg-[#B19C55]`}>
                ไปที่ข่าวสาร <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={close} className={`${h} h-11 rounded-md px-5 text-sm font-semibold uppercase text-[#0C3A5D] ring-1 ring-[#0C3A5D]/25 hover:bg-[#F6F4EE]`}>
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* นโยบายคุ้มครองข้อมูลส่วนบุคคล */}
      {open === "privacy" && (
        <div role="dialog" aria-modal="true" aria-label="นโยบายคุ้มครองข้อมูลส่วนบุคคล" className="fixed left-1/2 top-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg bg-white">
          <div className="flex items-center justify-between bg-[#0C3A5D] px-6 py-4 text-white">
            <p className={`${h} text-sm font-bold uppercase italic`}>นโยบายคุ้มครองข้อมูลส่วนบุคคล</p>
            <button type="button" onClick={close} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6 sm:p-8">
            <p className="leading-relaxed text-slate-700">{PRIVACY}</p>
            <button type="button" onClick={close} className={`${h} mt-6 h-11 rounded-md bg-[#0C3A5D] px-6 text-sm font-semibold uppercase text-white hover:bg-[#082941]`}>
              รับทราบ
            </button>
          </div>
        </div>
      )}

      {/* ขึ้นบนสุด */}
      {showTop && !open && (
        <a href="#top" aria-label="กลับขึ้นบนสุด" className="fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-md bg-[#0C3A5D] text-white shadow-lg hover:bg-[#082941]">
          <ArrowUp className="h-5 w-5" />
        </a>
      )}
    </>
  );
}
