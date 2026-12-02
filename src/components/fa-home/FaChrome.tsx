"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpRight, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/display";
import { condensed } from "@/components/typefaces/condensed";
import { POPUP, PRIVACY, SECTIONS, THAI_LEAGUE_URL } from "@/lib/fa-home";

export type SearchItem = { title: string; sub: string; href: string; kind: string };

const h = display.className;
const c = condensed.className;
const POPUP_KEY = "fa-home-popup-v1";
const NAV = SECTIONS.filter((s) => ["highlights", "news", "directory", "jersey", "about", "documents", "contact"].includes(s.id));

// เปิดหน้าต่างนโยบายคุ้มครองข้อมูลจากที่ไหนก็ได้ในหน้า (เช่น ลิงก์ท้ายเว็บ)
export function PrivacyButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("fa:privacy"))} className={className}>
      นโยบายคุ้มครองข้อมูลส่วนบุคคล
    </button>
  );
}

// ส่วนที่โต้ตอบได้ของหน้าแรก FA Thailand: แถบความคืบหน้าการเลื่อน · แถบบน · หัวเว็บ · สารบัญ (drawer) · ค้นหา · ป๊อปอัปประกาศ (ครั้งเดียวต่อเครื่อง) · นโยบายข้อมูล · ปุ่มขึ้นบนสุด
export function FaChrome({ today, search }: { today: string; search: SearchItem[] }) {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [open, setOpen] = useState<"menu" | "search" | "popup" | "privacy" | null>(null);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      setShowTop(window.scrollY > 700);
    };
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
      {/* ความคืบหน้าการเลื่อน */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-60 h-0.5 bg-transparent">
        <div className="h-full origin-left bg-[#c8102e]" style={{ transform: `scaleX(${progress})` }} />
      </div>

      {/* แถบบนสุด */}
      <div className="bg-[#0d1117] text-white/65">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-xs sm:px-6">
          <a href="#highlights" className="flex min-w-0 items-center gap-2 hover:text-white">
            <span className={`${c} flex-none bg-[#c8102e] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white`}>Official update</span>
            <span className="truncate">ข่าวสารและประกาศจากสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ</span>
            <ArrowUpRight className="h-3.5 w-3.5 flex-none" />
          </a>
          <span className="hidden flex-none items-center gap-4 md:flex">
            <span>{today}</span>
            <span className={`${c} font-bold uppercase tracking-[0.18em]`}>Est. 1916</span>
          </span>
        </div>
      </div>

      {/* หัวเว็บ */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <BrandLogo tone="navy" className="h-11 sm:h-12" priority />
            <span className="hidden min-w-0 border-l-2 border-[#0d1117] pl-3 leading-tight sm:block">
              <span className={`${h} block truncate text-[15px] font-semibold`}>สมาคมกีฬาฟุตบอลแห่งประเทศไทย</span>
              <span className={`${c} block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500`}>The Football Association of Thailand</span>
            </span>
          </Link>
          <nav aria-label="เมนูหลัก" className="ml-auto hidden items-center text-sm font-semibold xl:flex">
            {NAV.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="px-2.5 py-2 decoration-[#c8102e] decoration-2 underline-offset-[6px] hover:underline">
                {s.th.split(" · ")[0]}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex flex-none items-center gap-1.5 xl:ml-2">
            <button type="button" onClick={() => setOpen("search")} aria-label="ค้นหา" className="flex h-10 w-10 items-center justify-center text-[#0d1117] ring-1 ring-slate-200 hover:bg-slate-50">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setOpen("menu")} className="flex h-10 items-center gap-2 bg-[#0d1117] px-3.5 text-white hover:bg-[#c8102e]">
              <Menu className="h-4 w-4" />
              <span className={`${c} text-sm font-bold uppercase tracking-[0.15em]`}>Menu</span>
            </button>
          </div>
        </div>
        <FlagBand />
      </header>

      {/* ===== หน้าต่างซ้อน ===== */}
      {open && <div className="fixed inset-0 z-50 bg-[#0d1117]/60 backdrop-blur-[2px]" onClick={close} aria-hidden />}

      {/* สารบัญทั้งหมด */}
      {open === "menu" && (
        <aside role="dialog" aria-modal="true" aria-label="สารบัญ" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto bg-white">
          <div className="flex items-center justify-between border-b-2 border-[#0d1117] px-6 py-5">
            <div>
              <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-[#c8102e]`}>Complete directory</p>
              <p className={`${h} text-2xl font-bold`}>สารบัญหมวดหมู่ทั้งหมด</p>
            </div>
            <CloseButton onClick={close} />
          </div>
          <ol className="divide-y divide-slate-200 px-6">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} onClick={close} className="group grid grid-cols-[2.25rem_1fr_auto] items-center gap-3 py-3.5">
                  <span className={`${c} text-2xl font-extrabold text-slate-300 group-hover:text-[#c8102e]`}>{s.no}</span>
                  <span>
                    <span className="block font-semibold">{s.th}</span>
                    <span className={`${c} block text-xs font-bold uppercase tracking-[0.15em] text-slate-400`}>{s.en}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-[#0d1117]" />
                </a>
              </li>
            ))}
          </ol>
          <div className="mt-auto space-y-1 bg-[#eef0f3] px-6 py-5 text-sm font-semibold">
            <p className={`${c} mb-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Gateways</p>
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
        <div role="dialog" aria-modal="true" aria-label="ค้นหา" className="fixed inset-x-0 top-0 z-50 mx-auto mt-[10vh] w-[min(42rem,calc(100%-2rem))] bg-white shadow-2xl">
          <div className="flex items-center gap-3 border-b-2 border-[#0d1117] px-5">
            <Search className="h-5 w-5 flex-none text-slate-400" />
            <input
              ref={input}
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาข่าวสาร เอกสาร และหมวดหมู่ของสมาคมฯ"
              className="h-16 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
            />
            <kbd className={`${c} flex-none border border-slate-300 px-1.5 text-xs font-bold text-slate-500`}>ESC</kbd>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {!q.trim() ? (
              <p className="px-5 py-8 text-sm text-slate-500">พิมพ์คำค้นหาเพื่อดูรายการข่าวสารและเอกสารของสมาคมฯ</p>
            ) : results.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">ไม่พบรายการที่ตรงกับ “{q.trim()}”</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {results.map((r) => (
                  <li key={`${r.kind}-${r.href}-${r.title}`}>
                    <a href={r.href} onClick={close} className="flex items-start gap-3 px-5 py-3.5 hover:bg-slate-50">
                      <span className={`${c} mt-0.5 w-20 flex-none text-xs font-bold uppercase tracking-[0.12em] text-[#c8102e]`}>{r.kind}</span>
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug">{r.title}</span>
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
        <div role="dialog" aria-modal="true" aria-label="ประกาศ" className="fixed left-1/2 top-1/2 z-50 w-[min(30rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 bg-white">
          <FlagBand />
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-[#c8102e]`}>Announcement</p>
              <CloseButton onClick={close} />
            </div>
            <p className={`${h} mt-2 text-2xl font-bold leading-snug`}>{POPUP.title}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{POPUP.text}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href="#news" onClick={close} className="inline-flex h-11 items-center gap-2 bg-[#0d1117] px-5 text-sm font-semibold text-white hover:bg-[#c8102e]">
                ไปที่ข่าวสาร <ArrowRight className="h-4 w-4" />
              </a>
              <button type="button" onClick={close} className="h-11 px-5 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* นโยบายคุ้มครองข้อมูลส่วนบุคคล */}
      {open === "privacy" && (
        <div role="dialog" aria-modal="true" aria-label="นโยบายคุ้มครองข้อมูลส่วนบุคคล" className="fixed left-1/2 top-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 bg-white p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#0d1117] pb-4">
            <div>
              <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-[#c8102e]`}>Privacy & Policy</p>
              <p className={`${h} text-2xl font-bold`}>นโยบายคุ้มครองข้อมูลส่วนบุคคล</p>
            </div>
            <CloseButton onClick={close} />
          </div>
          <p className="mt-5 leading-relaxed text-slate-700">{PRIVACY}</p>
          <button type="button" onClick={close} className="mt-6 h-11 bg-[#0d1117] px-6 text-sm font-semibold text-white hover:bg-[#c8102e]">
            รับทราบ
          </button>
        </div>
      )}

      {/* ขึ้นบนสุด */}
      {showTop && !open && (
        <a href="#top" aria-label="กลับขึ้นบนสุด" className="fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center bg-[#0d1117] text-white shadow-lg hover:bg-[#c8102e]">
          <ArrowUp className="h-5 w-5" />
        </a>
      )}
    </>
  );
}

export function FlagBand({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex flex-col ${className}`}>
      <span className="h-0.5 bg-[#c8102e]" />
      <span className="h-0.5 bg-white" />
      <span className="h-1 bg-[#1e2b6e]" />
      <span className="h-0.5 bg-white" />
      <span className="h-0.5 bg-[#c8102e]" />
    </div>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="ปิด" className="flex h-10 w-10 flex-none items-center justify-center ring-1 ring-slate-200 hover:bg-slate-50">
      <X className="h-5 w-5" />
    </button>
  );
}
