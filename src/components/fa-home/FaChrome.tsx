"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUp, ArrowUpRight, ChevronDown, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/federation";
import { PRIVACY, SECTIONS, THAI_LEAGUE_URL } from "@/lib/fa-home";
import { DEFAULT_FA_NAV, NT_PAGES, teamColumns, type FaNavItem, type NavTeam } from "@/lib/fa-nav";
import { useSearchIndex } from "@/components/site-search/useSearchIndex";

export type SearchItem = { title: string; sub: string; href: string; kind: string };

const h = display.className;

// เมนูหลัก (ตั้งค่าได้ที่ระบบจัดการเว็บ FA Thailand · ค่าเริ่มต้นใน lib/fa-nav.ts) — หมวดอื่นอยู่ในเมนูทั้งหมด = ปุ่มสามแถบ
// ฟุตบอลทีมชาติไทย → ศูนย์รวมทีมชาติไทยทุกชุด (/thailand-national-team) ชี้แล้วเลื่อนลงเป็นรายชื่อทีมทุกชุด · ลีก-การแข่งขัน → เว็บไทยลีก (เปิดแท็บใหม่)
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
// สี: กรมท่า #0C3A5D · ขาว · ทอง #9B8740 (ตัวทองบนพื้นขาวใช้ #7D6B2C · บนพื้นกรมท่าใช้ #CDBB7E ให้อ่านง่าย) · ทรงมน: ปุ่มแคปซูล การ์ด/หน้าต่างมุมโค้งใหญ่ (แบบฝ่ายเทคนิค)
// แถบน้ำเงินเข้ม (โลโก้ขาว + เมนูหลัก 5 อัน + ค้นหา + เมนูทั้งหมด) ติดด้านบนตลอด · ไม่มีลิงก์หมวดย่อยของฝ่ายเทคนิค · เมนูทั้งหมด (drawer) · ค้นหา · ป๊อปอัปประกาศ · นโยบายข้อมูล
export function FaChrome({ nav = DEFAULT_FA_NAV, teams = [] }: { nav?: FaNavItem[]; teams?: NavTeam[] }) {
  const path = usePathname();
  const [showTop, setShowTop] = useState(false);
  const [solid, setSolid] = useState(false); // เลื่อนลงแล้ว = แถบขาว (บนภาพส่วนบน = โปร่งใส)
  const [open, setOpen] = useState<"menu" | "search" | "privacy" | null>(null);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  // รายการค้นหาโหลดเมื่อเปิดช่องค้นหา (หรือชี้ที่ปุ่มค้นหา) — ไม่ฝังมากับทุกหน้า
  const { items: search, load: loadSearch } = useSearchIndex<SearchItem>("/api/search/fa");
  useEffect(() => {
    if (open === "search") loadSearch();
  }, [open, loadSearch]);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 700);
      setSolid(window.scrollY > 24);
    };
    onScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))) {
        e.preventDefault();
        setOpen("search");
      }
    };
    const onPrivacy = () => setOpen("privacy");
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("fa:privacy", onPrivacy);
    return () => {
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

  const close = () => setOpen(null);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return (search ?? []).filter((s) => `${s.title} ${s.sub}`.toLowerCase().includes(term)).slice(0, 12);
  }, [q, search]);

  return (
    <>
      {/* แถบหลัก (แบบเดียวกับหัวเว็บฝ่ายเทคนิค): โปร่งใสบนภาพส่วนบน → เลื่อนลงเป็นแถบขาวกระจก · เส้นทองบนสุด · โลโก้ + ชื่อ · เมนูเป็นแคปซูลเดียวชิดขวา */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow] duration-300 ${solid ? "bg-white/90 shadow-[0_1px_0_rgb(15_23_42/0.06),0_12px_32px_-20px_rgb(4_34_58/0.45)] backdrop-blur-lg" : "bg-transparent"}`}
      >
        <div className="h-0.5 bg-linear-to-r from-[#9B8740] via-[#E3C46B] to-[#9B8740]" />
        <div className={`mx-auto flex max-w-7xl items-center px-4 transition-[height] duration-300 sm:px-6 ${solid ? "h-16" : "h-20"}`}>
          <Link href="/" className="flex flex-none items-center gap-3" aria-label="FA Thailand — หน้าแรก">
            <BrandLogo tone={solid ? "navy" : "white"} className={`transition-[height] duration-300 ${solid ? "h-9" : "h-11"}`} priority />
            <span className={`hidden h-8 w-px transition-colors duration-300 sm:block lg:hidden xl:block ${solid ? "bg-slate-200" : "bg-white/25"}`} />
            <span className={`hidden leading-tight transition-colors duration-300 sm:block lg:hidden xl:block ${solid ? "text-[#0C3A5D]" : "text-white"}`}>
              <span className={`${h} block text-base font-semibold`}>FA Thailand</span>
              <span className={`block text-[11px] ${solid ? "text-slate-500" : "text-white/70"}`}>สมาคมกีฬาฟุตบอลแห่งประเทศไทย</span>
            </span>
          </Link>
          <div className="flex-1" />
          <nav
            aria-label="เมนูหลัก"
            className={`hidden items-center gap-0.5 rounded-full p-1 text-sm font-medium transition-colors duration-300 lg:flex ${solid ? "bg-slate-100/90 ring-1 ring-slate-200/80" : "bg-white/10 ring-1 ring-white/15 backdrop-blur-md"}`}
          >
            {nav.map((n) => {
              const on = !n.external && isActive(path, n.href);
              const cls = `inline-flex items-center gap-1 rounded-full px-4 py-2 transition-colors ${on ? "bg-white text-[#0C3A5D] shadow-sm" : solid ? "text-slate-600 hover:bg-white hover:text-[#0C3A5D] hover:shadow-sm" : "text-white/85 hover:bg-white/15 hover:text-white"}`;
              const hasMenu = (n.dropdown === "teams" && teams.length > 0) || (n.children?.length ?? 0) > 0;
              const link = n.external ? (
                <a href={n.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {n.label} <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                </a>
              ) : (
                <Link href={n.href} aria-current={on ? "page" : undefined} className={cls}>
                  {n.label}
                  {hasMenu && <ChevronDown className="h-3.5 w-3.5 opacity-60 transition-transform duration-300 group-hover/nav:rotate-180 group-focus-within/nav:rotate-180" />}
                </Link>
              );
              if (!hasMenu) return <span key={n.href + n.label}>{link}</span>;
              return (
                <span key={n.href + n.label} className="group/nav relative">
                  {link}
                  <NavPanel item={n} teams={teams} />
                </span>
              );
            })}
          </nav>
          <div className="flex flex-none items-center gap-2 lg:ml-3">
            <button
              type="button"
              onClick={() => setOpen("search")}
              onPointerEnter={loadSearch}
              onFocus={loadSearch}
              aria-label="ค้นหา"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${solid ? "text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-[#0C3A5D]" : "bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-md hover:bg-white/20"}`}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setOpen("menu")}
              aria-label="เมนูทั้งหมด"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${solid ? "text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100" : "bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-white/20"}`}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* ===== หน้าต่างซ้อน ===== */}
      {open && <div className="fixed inset-0 z-50 bg-[#051A2B]/55 backdrop-blur-sm" onClick={close} aria-hidden />}

      {/* เมนูทั้งหมด */}
      {open === "menu" && (
        <aside role="dialog" aria-modal="true" aria-label="เมนูทั้งหมด" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto bg-[#F6F4EE] sm:inset-y-3 sm:right-3 sm:rounded-[2rem] sm:shadow-2xl">
          <div className="flex items-center justify-between px-6 pb-2 pt-6">
            <p className={`${h} text-2xl font-semibold text-[#0C3A5D]`}>เมนูทั้งหมด</p>
            <button type="button" onClick={close} aria-label="ปิด" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0C3A5D] ring-1 ring-black/5 hover:bg-[#0C3A5D] hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <ul className="space-y-1.5 px-4 py-3">
            <li>
              <Link href="/" onClick={close} aria-current={path === "/" ? "page" : undefined} className="flex items-center justify-between rounded-2xl bg-white px-5 py-3.5 font-semibold text-[#0C3A5D] ring-1 ring-black/5 transition-colors hover:bg-[#0C3A5D] hover:text-white aria-[current=page]:bg-[#0C3A5D] aria-[current=page]:text-white">
                หน้าแรก <ArrowRight className="h-4 w-4 opacity-50" />
              </Link>
            </li>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <Link href={s.href} onClick={close} aria-current={isActive(path, s.href) ? "page" : undefined} className="flex items-center justify-between rounded-2xl bg-white px-5 py-3.5 font-semibold text-[#0C3A5D] ring-1 ring-black/5 transition-colors hover:bg-[#0C3A5D] hover:text-white aria-[current=page]:bg-[#0C3A5D] aria-[current=page]:text-white">
                  {s.th}
                  <ArrowRight className="h-4 w-4 opacity-50" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-4 mb-4 mt-auto space-y-1 rounded-3xl bg-[#0C3A5D] px-5 py-4 text-sm font-semibold text-white">
            <Link href="/technical" className="flex items-center justify-between py-1.5 hover:underline">
              ฝ่ายเทคนิค <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-1.5 hover:underline">
              ลีก-การแข่งขัน (ไทยลีก) <ArrowUpRight className="h-4 w-4" />
            </a>
            <button type="button" onClick={() => setOpen("privacy")} className="flex w-full items-center justify-between py-1.5 text-left hover:underline">
              นโยบายคุ้มครองข้อมูลส่วนบุคคล <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}

      {/* ค้นหา */}
      {open === "search" && (
        <div role="dialog" aria-modal="true" aria-label="ค้นหา" className="fixed inset-x-0 top-0 z-50 mx-auto mt-[10vh] w-[min(42rem,calc(100%-2rem))] overflow-hidden rounded-3xl bg-white shadow-2xl">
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
            <kbd className="flex-none rounded-full border border-[#E6E1D3] px-2 text-[10px] font-semibold text-slate-500">ESC</kbd>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {!q.trim() ? (
              <p className="px-5 py-8 text-sm text-slate-500">พิมพ์คำค้นหาเพื่อดูรายการข่าวสารและเอกสารของสมาคมฯ</p>
            ) : results.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">{search ? `ไม่พบรายการที่ตรงกับ “${q.trim()}”` : "กำลังโหลด…"}</p>
            ) : (
              <ul className="divide-y divide-[#E6E1D3]">
                {results.map((r) => (
                  <li key={`${r.kind}-${r.href}-${r.title}`}>
                    <a href={r.href} onClick={close} {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-start gap-3 px-5 py-3.5 hover:bg-[#F6F4EE]">
                      <span className="mt-0.5 w-20 flex-none rounded-full bg-[#9B8740]/15 px-2 py-0.5 text-center text-[11px] font-semibold text-[#7D6B2C]">{r.kind}</span>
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

      {/* นโยบายคุ้มครองข้อมูลส่วนบุคคล */}
      {open === "privacy" && (
        <div role="dialog" aria-modal="true" aria-label="นโยบายคุ้มครองข้อมูลส่วนบุคคล" className="fixed left-1/2 top-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[2rem] bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#0C3A5D] px-6 py-4 text-white">
            <p className={`${h} text-base font-medium`}>นโยบายคุ้มครองข้อมูลส่วนบุคคล</p>
            <button type="button" onClick={close} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6 sm:p-8">
            <p className="leading-relaxed text-slate-700">{PRIVACY}</p>
            <button type="button" onClick={close} className="mt-6 h-11 rounded-full bg-[#0C3A5D] px-6 text-sm font-semibold text-white hover:bg-[#082941]">
              รับทราบ
            </button>
          </div>
        </div>
      )}

      {/* ขึ้นบนสุด */}
      {showTop && !open && (
        <a href="#top" aria-label="กลับขึ้นบนสุด" className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#0C3A5D] text-white shadow-lg ring-4 ring-white/70 hover:bg-[#082941]">
          <ArrowUp className="h-5 w-5" />
        </a>
      )}
    </>
  );
}

// เมนูดรอปดาวน์ของแถบเมนู: ชี้ (หรือกด Tab เข้า) แล้วแผงเลื่อนลงจากใต้ปุ่ม — ทีมทุกชุดแยกคอลัมน์ ชาย / หญิง / ฟุตซอล-ชายหาด หรือลิงก์ย่อยที่ตั้งไว้
// แผงอยู่ห่างจากปุ่มด้วย padding (ไม่ใช่ margin) เมาส์เลื่อนจากปุ่มลงมาที่แผงได้โดยแผงไม่หาย
function NavPanel({ item, teams }: { item: FaNavItem; teams: NavTeam[] }) {
  const cols = item.dropdown === "teams" ? teamColumns(teams) : [];
  const links = item.children ?? [];
  return (
    <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 opacity-0 transition-[opacity,visibility] duration-200 group-focus-within/nav:visible group-focus-within/nav:opacity-100 group-hover/nav:visible group-hover/nav:opacity-100">
      <div className="-translate-y-3 overflow-hidden rounded-[1.5rem] bg-white text-left text-[#0C3A5D] shadow-[0_30px_60px_-24px_rgb(4_34_58/0.45)] ring-1 ring-black/5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within/nav:translate-y-0 group-hover/nav:translate-y-0">
        {cols.length > 0 && (
          <div className="grid w-max max-w-[min(48rem,calc(100vw-2rem))] grid-cols-3 gap-8 p-6">
            {cols.map((c) => (
              <div key={c.title} className="min-w-40">
                <p className="text-xs font-semibold text-[#7D6B2C]">{c.title}</p>
                <ul className="mt-3 space-y-0.5">
                  {c.teams.map((t) => (
                    <li key={t.slug}>
                      <Link href={`/thailand-national-team/${t.slug}`} className="-mx-2 flex rounded-lg px-2 py-1.5 text-sm font-medium transition-colors hover:bg-[#F2F5F9]">
                        {t.short}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {cols.length > 0 && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 bg-[#F6F4EE] px-6 py-3 text-sm font-semibold">
            {NT_PAGES.map((l) => (
              <Link key={l.href} href={l.href} className="inline-flex items-center gap-1 py-1 hover:text-[#7D6B2C]">
                {l.label}
                <ArrowRight className="h-3.5 w-3.5 opacity-50" />
              </Link>
            ))}
          </div>
        )}
        {cols.length === 0 && links.length > 0 && (
          <ul className="min-w-56 p-2">
            {links.map((l) => (
              <li key={l.href + l.label}>
                <a
                  href={l.href}
                  {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex items-center justify-between gap-4 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[#F2F5F9]"
                >
                  {l.label}
                  {l.external ? <ArrowUpRight className="h-3.5 w-3.5 opacity-50" /> : <ArrowRight className="h-3.5 w-3.5 opacity-40" />}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
