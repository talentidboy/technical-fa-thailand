"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronDown, CornerDownLeft, Menu, Search, X } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import fx from "./cs.module.css";

// หัวเว็บของ "ช้างศึก" (ทุกหน้าใต้ /chang-suek) — แยกจากหัวเว็บสมาคมฯ:
// แถบผลการแข่งขันวิ่ง · เมนูลอยแบบกระจก (ย่อเมื่อเลื่อน + แถบความคืบหน้าการอ่าน) · เมกะเมนูทีมชาติ · ค้นหานักเตะ/ทีม/ข่าว (Ctrl+K) · เมนูเต็มจอบนมือถือ
const h = display.className;
const CREST = "/changsuek/crest.webp";

export type CsNavTeam = { slug: string; short: string; name: string; group: string; coach: string | null; players: number };
export type CsTick = { team: string; home: string; away: string; score: string; result: "W" | "D" | "L" | null };
export type CsSearchItem = { title: string; sub: string; href: string; kind: string };

const NAV = [
  { href: "/chang-suek", label: "หน้าหลัก" },
  { href: "#teams", label: "ทีมชาติ", mega: true },
  { href: "/chang-suek/matches", label: "โปรแกรม-ผล" },
  { href: "/chang-suek/news", label: "ข่าว" },
  { href: "/chang-suek/stats", label: "สถิติ" },
  { href: "/chang-suek/coaches", label: "ทำเนียบโค้ช" },
];
const GROUPS = ["ฟุตบอลชาย", "ฟุตบอลหญิง", "ฟุตซอล", "ฟุตบอลชายหาด"];
const DOT = { W: "bg-emerald-400", D: "bg-slate-400", L: "bg-[#FF4D63]" } as const;

export function CsChrome({ teams, ticker, search }: { teams: CsNavTeam[]; ticker: CsTick[]; search: CsSearchItem[] }) {
  const path = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<"mega" | "menu" | "search" | null>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const megaTimer = useRef<number | null>(null);

  const teamSlugs = useMemo(() => new Set(teams.map((t) => t.slug)), [teams]);
  const active = (href: string) => {
    if (href === "#teams") return teamSlugs.has(path.split("/")[2] ?? "");
    if (href === "/chang-suek") return path === "/chang-suek";
    return path === href || path.startsWith(`${href}/`);
  };

  // ปิดหน้าต่างเมื่อเปลี่ยนหน้า
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setOpen(null);
  }

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
        raf = 0;
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setQ("");
        setSel(0);
        setOpen("search");
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open === "menu" || open === "search" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return search.filter((s) => `${s.title} ${s.sub}`.toLowerCase().includes(t)).slice(0, 14);
  }, [q, search]);

  const openMega = () => {
    if (megaTimer.current) window.clearTimeout(megaTimer.current);
    setOpen((o) => (o === "menu" || o === "search" ? o : "mega"));
  };
  const closeMegaSoon = () => {
    if (megaTimer.current) window.clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => setOpen((o) => (o === "mega" ? null : o)), 160);
  };

  return (
    <>
      {/* แถบความคืบหน้าการเลื่อนหน้า (scroll-driven — เบราว์เซอร์ที่ไม่รองรับจะไม่แสดง) */}
      <div aria-hidden className={`${fx.scrollProgress} fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-linear-to-r from-[#D21F3C] via-[#FF4D63] to-[#CDBB7E]`} />

      {/* แถบผลการแข่งขันวิ่ง */}
      <div className={`${fx.marqueeWrap} relative z-40 flex h-9 items-center overflow-hidden border-b border-white/[0.06] bg-[#030912] text-xs`}>
        <span className={`${h} relative z-10 flex h-full flex-none items-center gap-2 bg-[#D21F3C] px-4 font-bold uppercase italic tracking-wide`}>
          <span className="relative flex h-2 w-2">
            <span className={`absolute inline-flex h-full w-full rounded-full bg-white ${fx.ping}`} />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
          </span>
          ผลล่าสุด
        </span>
        <div className="relative flex-1 overflow-hidden">
          <ul className={`${fx.marquee} flex w-max items-center`} style={{ animationDuration: `${Math.max(30, ticker.length * 5)}s` }}>
            {[...ticker, ...ticker].map((t, i) => (
              <li key={i} aria-hidden={i >= ticker.length} className="flex items-center gap-2 whitespace-nowrap px-5 text-white/75">
                <span className={`h-1.5 w-1.5 rounded-full ${t.result ? DOT[t.result] : "bg-white/40"}`} />
                <span className="font-semibold text-[#CDBB7E]">{t.team}</span>
                <span>{t.home}</span>
                <span className={`${h} rounded bg-white/10 px-1.5 font-bold text-white`}>{t.score}</span>
                <span>{t.away}</span>
                <span aria-hidden className="pl-3 text-white/20">/</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* เมนูหลักแบบลอย */}
      <header className="sticky top-0 z-50 -mb-[4.75rem] px-3 pt-3 sm:px-5">
        <div
          className={`mx-auto flex h-16 max-w-7xl items-center gap-3 rounded-full px-2.5 transition-[background-color,box-shadow,transform] duration-300 ${fx.ease} sm:px-3 ${
            scrolled || open ? "bg-[#06111F]/85 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur-xl" : "bg-white/[0.04] ring-1 ring-white/10 backdrop-blur-md"
          }`}
        >
          <Link href="/chang-suek" className="group flex flex-none items-center gap-2.5 rounded-full py-1 pl-1.5 pr-3" aria-label="ช้างศึก — หน้าหลัก">
            <Image src={CREST} alt="" width={36} height={47} priority className={`h-11 w-auto transition-transform duration-500 ${fx.ease} group-hover:-rotate-6 group-hover:scale-105`} />
            <span className="leading-none">
              <span className={`${h} block text-xl font-extrabold uppercase italic tracking-tight`}>ช้างศึก</span>
              <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.22em] text-[#CDBB7E]">Thailand National Teams</span>
            </span>
          </Link>

          <nav aria-label="เมนูช้างศึก" className="ml-auto hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) =>
              n.mega ? (
                <button
                  key={n.label}
                  type="button"
                  aria-expanded={open === "mega"}
                  aria-haspopup="true"
                  onClick={() => setOpen((o) => (o === "mega" ? null : "mega"))}
                  onMouseEnter={openMega}
                  onMouseLeave={closeMegaSoon}
                  className={`${h} relative inline-flex min-h-10 items-center gap-1 rounded-full px-4 text-[15px] font-semibold italic transition-colors duration-150 ${active(n.href) || open === "mega" ? "bg-[#D21F3C] text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
                >
                  {n.label}
                  <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${fx.ease} ${open === "mega" ? "rotate-180" : ""}`} />
                </button>
              ) : (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={`${h} inline-flex min-h-10 items-center rounded-full px-4 text-[15px] font-semibold italic transition-colors duration-150 ${active(n.href) ? "bg-[#D21F3C] text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
                >
                  {n.label}
                </Link>
              ),
            )}
          </nav>

          <div className="ml-auto flex flex-none items-center gap-1.5 lg:ml-2">
            <button
              type="button"
              onClick={() => {
                setQ("");
                setSel(0);
                setOpen("search");
              }}
              aria-label="ค้นหานักเตะ ทีม และข่าว"
              className="flex h-11 items-center gap-2 rounded-full px-3 text-white/80 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white xl:px-4"
            >
              <Search className="h-4 w-4" />
              <span className="hidden text-sm xl:inline">ค้นหานักเตะ</span>
              <kbd className="hidden rounded-md bg-white/10 px-1.5 text-[10px] font-semibold text-white/60 xl:inline">Ctrl K</kbd>
            </button>
            <Link href="/" className="hidden h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#050E1A] transition-colors hover:bg-[#CDBB7E] sm:flex">
              <ArrowLeft className="h-4 w-4" /> FA Thailand
            </Link>
            <button type="button" onClick={() => setOpen("menu")} aria-label="เมนูทั้งหมด" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D21F3C] transition-colors hover:bg-[#B5172F] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* เมกะเมนู: ทีมชาติทุกชุด */}
        <div onMouseEnter={openMega} onMouseLeave={closeMegaSoon} className={`absolute inset-x-3 top-full hidden pt-3 sm:inset-x-5 lg:block ${open === "mega" ? "pointer-events-auto" : "pointer-events-none"}`}>
          <div className={`mx-auto max-w-7xl origin-top overflow-hidden rounded-[2rem] bg-[#06111F]/95 p-6 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10 backdrop-blur-xl transition-[opacity,transform] duration-300 ${fx.ease} ${open === "mega" ? "translate-y-0 scale-100 opacity-100" : "-translate-y-2 scale-[0.98] opacity-0"}`}>
            <div className="grid grid-cols-4 gap-6">
              {GROUPS.map((g, gi) => (
                <div key={g}>
                  <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#CDBB7E]">
                    <span className="h-3 w-1 rounded-full bg-[#D21F3C]" />
                    {g}
                  </p>
                  <ul className="mt-3 space-y-1">
                    {teams
                      .filter((t) => t.group === g)
                      .map((t, i) => (
                        <li key={t.slug} className={`transition-[opacity,transform] duration-300 ${fx.ease} ${open === "mega" ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"}`} style={{ transitionDelay: open === "mega" ? `${gi * 40 + i * 25}ms` : "0ms" }}>
                          <Link href={`/chang-suek/${t.slug}`} aria-current={path === `/chang-suek/${t.slug}` ? "page" : undefined} className="group flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/[0.07] aria-[current=page]:bg-[#D21F3C]/20">
                            <span className="min-w-0">
                              <span className={`${h} block text-lg font-bold uppercase italic leading-tight`}>{t.short}</span>
                              <span className="block truncate text-xs text-white/50">{t.coach ?? `${t.players} นักเตะ`}</span>
                            </span>
                            <ArrowRight className={`h-4 w-4 flex-none -translate-x-1 text-[#D21F3C] opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100`} />
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* เมนูเต็มจอ (มือถือ) */}
      <div className={`fixed inset-0 z-[60] overflow-y-auto bg-[#050E1A] transition-[opacity,visibility] duration-300 lg:hidden ${open === "menu" ? "visible opacity-100" : "invisible opacity-0"}`} role="dialog" aria-modal="true" aria-label="เมนูช้างศึก">
        <span aria-hidden className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D21F3C]/30 blur-3xl" />
        <div className="relative flex items-center justify-between px-5 pt-5">
          <span className="flex items-center gap-2.5">
            <Image src={CREST} alt="" width={36} height={47} className="h-11 w-auto" />
            <span className={`${h} text-xl font-extrabold uppercase italic`}>ช้างศึก</span>
          </span>
          <button type="button" onClick={() => setOpen(null)} aria-label="ปิดเมนู" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="relative px-5 pb-10 pt-8">
          <ul className="space-y-1">
            {NAV.filter((n) => !n.mega).map((n, i) => (
              <li key={n.href} className={`transition-[opacity,transform] duration-500 ${fx.ease} ${open === "menu" ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0"}`} style={{ transitionDelay: open === "menu" ? `${80 + i * 45}ms` : "0ms" }}>
                <Link href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`${h} flex items-center justify-between py-2 text-4xl font-extrabold uppercase italic text-white/85 aria-[current=page]:text-[#D21F3C]`}>
                  {n.label}
                  <ArrowRight className="h-6 w-6 opacity-40" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#CDBB7E]">ทีมชาติทุกชุด</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {teams.map((t, i) => (
              <li key={t.slug} className={`transition-[opacity,transform] duration-500 ${fx.ease} ${open === "menu" ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`} style={{ transitionDelay: open === "menu" ? `${300 + i * 25}ms` : "0ms" }}>
                <Link href={`/chang-suek/${t.slug}`} className="block rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
                  <span className={`${h} block text-lg font-bold uppercase italic`}>{t.short}</span>
                  <span className="block truncate text-[11px] text-white/50">{t.group}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" className="mt-8 flex h-12 items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-[#050E1A]">
            <ArrowLeft className="h-4 w-4" /> กลับเว็บสมาคมฯ FA Thailand
          </Link>
        </nav>
      </div>

      {/* ค้นหา (Ctrl+K) */}
      {open === "search" && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-[#030912]/70 px-4 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label="ค้นหา" onClick={(e) => e.stopPropagation()} className={`${fx.popIn} w-full max-w-2xl overflow-hidden rounded-[1.75rem] bg-[#0A1829] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10`}>
            <div className="flex items-center gap-3 border-b border-white/10 px-5">
              <Search className="h-5 w-5 flex-none text-[#D21F3C]" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => Math.min(s + 1, Math.max(0, results.length - 1)));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => Math.max(0, s - 1));
                  } else if (e.key === "Enter" && results[sel]) {
                    router.push(results[sel].href);
                    setOpen(null);
                  }
                }}
                placeholder="ค้นหานักเตะ ทีมชาติ โค้ช หรือข่าว…"
                className="h-16 min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/35"
              />
              <kbd className="flex-none rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/50">ESC</kbd>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {!q.trim() ? (
                <div className="p-4">
                  <p className="text-xs text-white/45">ลองค้นหา</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["ศุภณัฏฐ์", "ธีราทร", "U23", "ฟุตซอล", "คิงส์คัพ", "ฮัดสัน"].map((s) => (
                      <button key={s} type="button" onClick={() => setQ(s)} className="rounded-full bg-white/[0.07] px-3 py-1.5 text-sm text-white/80 ring-1 ring-white/10 transition-colors hover:bg-white/15">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : results.length === 0 ? (
                <p className="p-6 text-sm text-white/50">ไม่พบ “{q.trim()}”</p>
              ) : (
                <ul>
                  {results.map((r, i) => (
                    <li key={`${r.kind}-${r.href}-${r.title}`}>
                      <Link href={r.href} onMouseEnter={() => setSel(i)} onClick={() => setOpen(null)} className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition-colors ${i === sel ? "bg-[#D21F3C]/20" : ""}`}>
                        <span className={`w-16 flex-none rounded-full px-2 py-0.5 text-center text-[10px] font-semibold ${i === sel ? "bg-[#D21F3C] text-white" : "bg-white/10 text-white/60"}`}>{r.kind}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{r.title}</span>
                          <span className="block truncate text-xs text-white/50">{r.sub}</span>
                        </span>
                        {i === sel && <CornerDownLeft className="h-4 w-4 flex-none text-white/50" />}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
