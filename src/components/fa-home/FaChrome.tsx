"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUp, ArrowUpRight, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display, mono } from "@/components/typefaces/editorial";
import { POPUP, PRIVACY, SECTIONS, THAI_LEAGUE_URL } from "@/lib/fa-home";

export type SearchItem = { title: string; sub: string; href: string; kind: string };
export type Announcement = { title: string; href: string } | null;

const h = display.className;
const m = mono.className;
const POPUP_KEY = "fa-home-popup-v1";
const BAR_KEY = "fa-bar-hidden";
// เมนูในแคปซูล (หมวดที่เหลืออยู่ในสารบัญ MENU) — ทุกหมวดเป็นหน้าของตัวเอง
const NAV = [
  { href: "/", label: "หน้าแรก" },
  ...SECTIONS.filter((s) => ["news", "competitions", "about", "documents", "contact"].includes(s.id)).map((s) => ({ href: s.href, label: s.th.split(" · ")[0] })),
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

// หัวเว็บของเว็บสมาคมฯ (ทุกหน้าในกลุ่ม (fa)):
// แถบประกาศบนสุด (ปิดได้) · เมนูแคปซูลสีขาวลอยอยู่ด้านบนตลอด · สารบัญ (drawer) · ค้นหา · ป๊อปอัปประกาศ (ครั้งเดียวต่อเครื่อง) · นโยบายข้อมูล · ปุ่มขึ้นบนสุด
// หน้าแรกเลื่อนภาพหลักขึ้นไปอยู่ใต้แคปซูล (ดู -mt ในหน้าแรก)
export function FaChrome({ search, announcement }: { search: SearchItem[]; announcement: Announcement }) {
  const path = usePathname();
  const [showTop, setShowTop] = useState(false);
  const [barHidden, setBarHidden] = useState(false);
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
      if (localStorage.getItem(BAR_KEY) === announcement?.href) setBarHidden(true);
      if (!localStorage.getItem(POPUP_KEY)) setOpen((v) => v ?? "popup");
    }, 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("fa:privacy", onPrivacy);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("fa:privacy", onPrivacy);
    };
  }, [announcement?.href]);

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
      {/* แถบประกาศ — ข่าวล่าสุด · ปิดแล้วไม่ขึ้นอีกจนกว่าจะมีข่าวใหม่ */}
      {announcement && !barHidden && (
        <div className="relative bg-[#17130E] text-[#F2EDE4]">
          <Link href={announcement.href} className="mx-auto flex min-h-10 max-w-7xl items-center justify-center gap-3 px-12 py-2 text-center text-xs hover:underline">
            <span className={`${m} hidden flex-none text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF9A7A] sm:inline`}>Latest</span>
            <span className="line-clamp-1">{announcement.title}</span>
            <ArrowRight className="h-3.5 w-3.5 flex-none" />
          </Link>
          <button
            type="button"
            aria-label="ปิดแถบประกาศ"
            onClick={() => {
              localStorage.setItem(BAR_KEY, announcement.href);
              setBarHidden(true);
            }}
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#F2EDE4]/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* เมนูแคปซูลลอย */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className="mx-auto flex max-w-6xl items-center gap-3 rounded-full bg-white/95 py-2 pl-3 pr-2 shadow-[0_12px_40px_-24px_rgb(23_19_14/0.55)] ring-1 ring-[#17130E]/10 backdrop-blur sm:pl-5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="FA Thailand — หน้าแรก">
            <BrandLogo tone="navy" className="h-9" priority />
            <span className={`${h} hidden text-sm font-semibold leading-tight text-[#17130E] md:block`}>
              สมาคมกีฬาฟุตบอล
              <br />
              แห่งประเทศไทย
            </span>
          </Link>
          <nav aria-label="เมนูหลัก" className="mx-auto hidden items-center gap-0.5 text-sm lg:flex">
            {NAV.map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`rounded-full px-3.5 py-2 transition-colors ${on ? "bg-[#17130E] text-white" : "text-[#17130E]/75 hover:bg-[#F2EDE4] hover:text-[#17130E]"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex flex-none items-center gap-1.5 lg:ml-0">
            <button type="button" onClick={() => setOpen("search")} aria-label="ค้นหา" className="flex h-10 w-10 items-center justify-center rounded-full text-[#17130E] hover:bg-[#F2EDE4]">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setOpen("menu")} aria-label="สารบัญทั้งหมด" className="flex h-10 w-10 items-center justify-center rounded-full text-[#17130E] hover:bg-[#F2EDE4]">
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/technical" className="hidden h-10 items-center gap-1.5 rounded-full bg-[#D9342B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#B92720] sm:inline-flex">
              ฝ่ายเทคนิค <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ===== หน้าต่างซ้อน ===== */}
      {open && <div className="fixed inset-0 z-50 bg-[#17130E]/55 backdrop-blur-[2px]" onClick={close} aria-hidden />}

      {/* สารบัญทั้งหมด */}
      {open === "menu" && (
        <aside role="dialog" aria-modal="true" aria-label="สารบัญ" className="fixed inset-y-3 right-3 z-50 flex w-[calc(100%-1.5rem)] max-w-md flex-col overflow-y-auto rounded-[28px] bg-[#F2EDE4]">
          <div className="flex items-center justify-between px-7 pb-4 pt-7">
            <div>
              <p className={`${m} text-[10px] font-bold uppercase tracking-[0.22em] text-[#D9342B]`}>Complete directory</p>
              <p className={`${h} mt-1 text-3xl font-medium`}>สารบัญทั้งหมด</p>
            </div>
            <CloseButton onClick={close} />
          </div>
          <ol className="divide-y divide-[#17130E]/10 border-y border-[#17130E]/10 px-7">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <Link href={s.href} onClick={close} aria-current={isActive(path, s.href) ? "page" : undefined} className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-3.5 aria-[current=page]:text-[#D9342B]">
                  <span className={`${m} text-xs font-bold text-[#17130E]/35 group-hover:text-[#D9342B]`}>{s.no}</span>
                  <span>
                    <span className="block font-semibold">{s.th}</span>
                    <span className={`${m} block text-[10px] uppercase tracking-[0.16em] text-[#17130E]/45`}>{s.en}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#17130E]/30 group-hover:text-[#17130E]" />
                </Link>
              </li>
            ))}
          </ol>
          <div className="mt-auto space-y-1 px-7 py-6 text-sm font-semibold">
            <p className={`${m} mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#17130E]/45`}>Gateways</p>
            <Link href="/" onClick={close} className="flex items-center justify-between py-1.5 hover:underline">
              หน้าแรก FA Thailand <ArrowRight className="h-4 w-4" />
            </Link>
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
        <div role="dialog" aria-modal="true" aria-label="ค้นหา" className="fixed inset-x-0 top-0 z-50 mx-auto mt-[10vh] w-[min(42rem,calc(100%-2rem))] overflow-hidden rounded-[24px] bg-white shadow-2xl">
          <div className="flex items-center gap-3 border-b border-[#17130E]/10 px-5">
            <Search className="h-5 w-5 flex-none text-[#17130E]/40" />
            <input
              ref={input}
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาข่าวสาร เอกสาร และหมวดหมู่ของสมาคมฯ"
              className="h-16 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#17130E]/40"
            />
            <kbd className={`${m} flex-none rounded-md border border-[#17130E]/15 px-1.5 text-[10px] font-bold text-[#17130E]/50`}>ESC</kbd>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {!q.trim() ? (
              <p className="px-5 py-8 text-sm text-[#17130E]/55">พิมพ์คำค้นหาเพื่อดูรายการข่าวสารและเอกสารของสมาคมฯ</p>
            ) : results.length === 0 ? (
              <p className="px-5 py-8 text-sm text-[#17130E]/55">ไม่พบรายการที่ตรงกับ “{q.trim()}”</p>
            ) : (
              <ul className="divide-y divide-[#17130E]/5">
                {results.map((r) => (
                  <li key={`${r.kind}-${r.href}-${r.title}`}>
                    <a href={r.href} onClick={close} {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-start gap-3 px-5 py-3.5 hover:bg-[#F2EDE4]">
                      <span className={`${m} mt-0.5 w-20 flex-none text-[10px] font-bold uppercase tracking-[0.14em] text-[#D9342B]`}>{r.kind}</span>
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug">{r.title}</span>
                        <span className="block truncate text-xs text-[#17130E]/55">{r.sub}</span>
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
        <div role="dialog" aria-modal="true" aria-label="ประกาศ" className="fixed left-1/2 top-1/2 z-50 w-[min(30rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] bg-[#F2EDE4]">
          <div className="h-2 bg-linear-to-r from-[#D9342B] via-[#F08A2B] to-[#FFC062]" />
          <div className="p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <p className={`${m} text-[10px] font-bold uppercase tracking-[0.22em] text-[#D9342B]`}>Announcement</p>
              <CloseButton onClick={close} />
            </div>
            <p className={`${h} mt-2 text-2xl font-medium leading-snug`}>{POPUP.title}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#17130E]/65">{POPUP.text}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link href="/news" onClick={close} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#17130E] px-5 text-sm font-semibold text-white hover:bg-[#D9342B]">
                ไปที่ข่าวสาร <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={close} className="h-11 rounded-full bg-white px-5 text-sm font-semibold ring-1 ring-[#17130E]/10 hover:bg-[#17130E]/5">
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* นโยบายคุ้มครองข้อมูลส่วนบุคคล */}
      {open === "privacy" && (
        <div role="dialog" aria-modal="true" aria-label="นโยบายคุ้มครองข้อมูลส่วนบุคคล" className="fixed left-1/2 top-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[28px] bg-[#F2EDE4] p-7 sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className={`${m} text-[10px] font-bold uppercase tracking-[0.22em] text-[#D9342B]`}>Privacy & Policy</p>
              <p className={`${h} mt-1 text-2xl font-medium`}>นโยบายคุ้มครองข้อมูลส่วนบุคคล</p>
            </div>
            <CloseButton onClick={close} />
          </div>
          <p className="mt-5 leading-relaxed text-[#17130E]/75">{PRIVACY}</p>
          <button type="button" onClick={close} className="mt-7 h-11 rounded-full bg-[#17130E] px-6 text-sm font-semibold text-white hover:bg-[#D9342B]">
            รับทราบ
          </button>
        </div>
      )}

      {/* ขึ้นบนสุด */}
      {showTop && !open && (
        <a href="#top" aria-label="กลับขึ้นบนสุด" className="fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-[#17130E] text-white shadow-lg hover:bg-[#D9342B]">
          <ArrowUp className="h-5 w-5" />
        </a>
      )}
    </>
  );
}

// แถบธงชาติ (แดง-ขาว-น้ำเงิน-ขาว-แดง) — ใช้ในหน้าข่าว/หน้าเดิมที่ยังอ้างถึง
export function FlagBand({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex flex-col ${className}`}>
      <span className="h-0.5 bg-[#D9342B]" />
      <span className="h-0.5 bg-white" />
      <span className="h-1 bg-[#14213D]" />
      <span className="h-0.5 bg-white" />
      <span className="h-0.5 bg-[#D9342B]" />
    </div>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="ปิด" className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white ring-1 ring-[#17130E]/10 hover:bg-[#17130E]/5">
      <X className="h-5 w-5" />
    </button>
  );
}
