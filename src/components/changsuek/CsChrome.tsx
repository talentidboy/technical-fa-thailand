"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronDown, CornerDownLeft, Menu, Search, X } from "lucide-react";
import { useSearchIndex } from "@/components/site-search/useSearchIndex";
import { display } from "@/components/typefaces/federation";
import fx from "./cs.module.css";
import { teamColumns, type NavTeam } from "@/lib/fa-nav";
import { NT_NAME, NT_NAME_EN } from "@/lib/nt-labels";

// หัวเว็บของ "ฟุตบอลทีมชาติไทย" (ทุกหน้าใต้ /thailand-national-team) — แยกจากหัวเว็บสมาคมฯ:
// เมนูลอยแบบกระจก (ย่อเมื่อเลื่อน + แถบความคืบหน้าการอ่าน) · "ทีมชาติ" กดแล้วเปิดหน้าเลือกทีม (/thailand-national-team/teams) ชี้แล้วเลื่อนลงเป็นรายชื่อทีมทุกชุด · ค้นหานักเตะ/ทีม/ข่าว (Ctrl+K) · เมนูเต็มจอบนมือถือ
const h = display.className;
const CREST = "/changsuek/crest.webp";

export type CsSearchItem = { title: string; sub: string; href: string; kind: string };

const NAV = [
  { href: "/thailand-national-team", label: "หน้าหลัก" },
  { href: "/thailand-national-team/teams", label: "ทีมชาติ" },
  { href: "/thailand-national-team/matches", label: "โปรแกรม-ผล" },
  { href: "/thailand-national-team/news", label: "ข่าว" },
  { href: "/thailand-national-team/coaches", label: "ทำเนียบโค้ช" },
];

export function CsChrome({ teams }: { teams: NavTeam[] }) {
  const teamSlugs = teams.map((t) => t.slug);
  const path = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<"menu" | "search" | null>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  // รายการค้นหา (~650 รายการ) โหลดเมื่อเปิดช่องค้นหา (หรือชี้ที่ปุ่มค้นหา) — เดิมฝังมากับทุกหน้า ≈ ครึ่งหนึ่งของ HTML
  const { items: search, load: loadSearch } = useSearchIndex<CsSearchItem>("/api/search/nt");
  useEffect(() => {
    if (open === "search") loadSearch();
  }, [open, loadSearch]);

  const active = (href: string) => {
    if (href === "/thailand-national-team") return path === "/thailand-national-team";
    // หน้าของแต่ละทีมนับอยู่ใต้เมนู "ทีมชาติ"
    if (href === "/thailand-national-team/teams" && teamSlugs.includes(path.split("/")[2] ?? "")) return true;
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
    return (search ?? []).filter((s) => `${s.title} ${s.sub}`.toLowerCase().includes(t)).slice(0, 14);
  }, [q, search]);

  return (
    <>
      {/* แถบความคืบหน้าการเลื่อนหน้า (scroll-driven — เบราว์เซอร์ที่ไม่รองรับจะไม่แสดง) */}
      <div aria-hidden className={`${fx.scrollProgress} fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-linear-to-r from-[#D21F3C] via-[#FF4D63] to-[#CDBB7E]`} />

      {/* เมนูหลักแบบลอย */}
      <header className="sticky top-0 z-50 -mb-[4.75rem] px-3 pt-3 sm:px-5">
        <div
          className={`mx-auto flex h-16 max-w-7xl items-center gap-3 rounded-full px-2.5 transition-[background-color,box-shadow,transform] duration-300 ${fx.ease} sm:px-3 ${
            scrolled || open ? "bg-[#06111F]/85 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur-xl" : "bg-white/[0.04] ring-1 ring-white/10 backdrop-blur-md"
          }`}
        >
          <Link href="/thailand-national-team" className="group flex min-w-0 items-center gap-2.5 rounded-full py-1 pl-1.5 pr-1 sm:pr-3" aria-label={`${NT_NAME} — หน้าหลัก`}>
            <Image src={CREST} alt="" width={36} height={47} priority className={`h-11 w-auto transition-transform duration-500 ${fx.ease} group-hover:-rotate-6 group-hover:scale-105`} />
            <span className="min-w-0 leading-none">
              <span className={`${h} block truncate text-base font-semibold uppercase sm:text-lg`}>{NT_NAME}</span>
              <span className="mt-0.5 block truncate text-[9px] font-semibold uppercase tracking-[0.04em] text-[#CDBB7E] sm:tracking-[0.18em]">{NT_NAME_EN}</span>
            </span>
          </Link>

          <nav aria-label="เมนูฟุตบอลทีมชาติไทย" className="ml-auto hidden items-center gap-2 whitespace-nowrap xl:flex">
            {NAV.map((n) => {
              const cls = `${h} inline-flex min-h-10 items-center gap-1 rounded-full px-4 text-[15px] font-semibold transition-colors duration-150 ${active(n.href) ? "bg-[#D21F3C] text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`;
              if (n.href !== "/thailand-national-team/teams" || teams.length === 0)
                return (
                  <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={cls}>
                    {n.label}
                  </Link>
                );
              // ทีมชาติ: ชี้ (หรือกด Tab เข้า) แล้วแผงรายชื่อทีมทุกชุดเลื่อนลงจากใต้ปุ่ม
              return (
                <span key={n.href} className="group/nav relative">
                  <Link href={n.href} aria-current={active(n.href) ? "page" : undefined} className={cls}>
                    {n.label}
                    <ChevronDown className="h-3.5 w-3.5 opacity-60 transition-transform duration-300 group-hover/nav:rotate-180 group-focus-within/nav:rotate-180" />
                  </Link>
                  <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 whitespace-normal pt-4 opacity-0 transition-[opacity,visibility] duration-200 group-focus-within/nav:visible group-focus-within/nav:opacity-100 group-hover/nav:visible group-hover/nav:opacity-100">
                    <div className={`-translate-y-3 rounded-[1.5rem] bg-[#06111F] p-6 shadow-[0_30px_70px_-24px_rgb(0_0_0/0.9)] ring-1 ring-white/10 transition-transform duration-300 ${fx.ease} group-focus-within/nav:translate-y-0 group-hover/nav:translate-y-0`}>
                      <div className="grid w-max grid-cols-3 gap-8">
                        {teamColumns(teams).map((c) => (
                          <div key={c.title} className="min-w-40">
                            <p className="text-xs font-semibold text-[#CDBB7E]">{c.title}</p>
                            <ul className="mt-3 space-y-0.5">
                              {c.teams.map((t) => (
                                <li key={t.slug}>
                                  <Link href={`/thailand-national-team/${t.slug}`} aria-current={path === `/thailand-national-team/${t.slug}` ? "page" : undefined} className="-mx-2 flex rounded-lg px-2 py-1.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:text-[#FF5A6E]">
                                    {t.short}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      <Link href="/thailand-national-team/teams" className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[#D21F3C]">
                        ดูทีมชาติไทยทุกชุด <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </span>
              );
            })}
          </nav>

          <div className="ml-auto flex flex-none items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setQ("");
                setSel(0);
                setOpen("search");
              }}
              onPointerEnter={loadSearch}
              onFocus={loadSearch}
              aria-label="ค้นหานักเตะ ทีม และข่าว"
              title="ค้นหา (Ctrl+K)"
              className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Search className="h-4 w-4" />
            </button>
            <Link href="/" className="hidden h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#050E1A] transition-colors hover:bg-[#CDBB7E] sm:flex">
              <ArrowLeft className="h-4 w-4" /> FA Thailand
            </Link>
            <button type="button" onClick={() => setOpen("menu")} aria-label="เมนูทั้งหมด" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D21F3C] transition-colors hover:bg-[#B5172F] xl:hidden">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

      </header>

      {/* เมนูเต็มจอ (มือถือ) */}
      <div className={`fixed inset-0 z-[60] overflow-y-auto bg-[#050E1A] transition-[opacity,visibility] duration-300 xl:hidden ${open === "menu" ? "visible opacity-100" : "invisible opacity-0"}`} role="dialog" aria-modal="true" aria-label="เมนูฟุตบอลทีมชาติไทย">
        <span aria-hidden className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D21F3C]/30 blur-3xl" />
        <div className="relative flex items-center justify-between px-5 pt-5">
          <span className="flex items-center gap-2.5">
            <Image src={CREST} alt="" width={36} height={47} className="h-11 w-auto" />
            <span className={`${h} text-lg font-semibold uppercase`}>{NT_NAME}</span>
          </span>
          <button type="button" onClick={() => setOpen(null)} aria-label="ปิดเมนู" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="relative px-5 pb-10 pt-8">
          <ul className="space-y-1">
            {NAV.map((n, i) => (
              <li key={n.href} className={`transition-[opacity,transform] duration-500 ${fx.ease} ${open === "menu" ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0"}`} style={{ transitionDelay: open === "menu" ? `${80 + i * 45}ms` : "0ms" }}>
                <Link href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`${h} flex items-center justify-between py-2 text-4xl font-semibold uppercase text-white/85 aria-[current=page]:text-[#D21F3C]`}>
                  {n.label}
                  <ArrowRight className="h-6 w-6 opacity-40" />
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
                <p className="p-6 text-sm text-white/50">{search ? `ไม่พบ “${q.trim()}”` : "กำลังโหลด…"}</p>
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
