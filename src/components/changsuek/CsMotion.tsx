"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import { Embers, Floodlights } from "./CsArt";
import fx from "./cs.module.css";

// ชิ้นส่วนที่ขยับได้ของหน้า "ช้างศึก" (ไม่ใช้ไลบรารีอนิเมชัน — CSS + IntersectionObserver + rAF)
// ทุกชิ้นเคารพ prefers-reduced-motion: แสดงค่าสุดท้ายทันที ไม่วนอัตโนมัติ
const h = display.className;

const RM = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(RM);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(RM).matches,
    () => false,
  );
}

function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

// ---------- ตัวเลขนับขึ้นเมื่อเลื่อนมาถึง ----------
export function CountUp({ to, decimals = 0, duration = 1400, suffix = "", className = "" }: { to: number; decimals?: number; duration?: number; suffix?: string; className?: string }) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.6);
  const reduced = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen || reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setV(to * (1 - Math.pow(1 - p, 4))); // ease-out quart
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, reduced, to, duration]);
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {(reduced ? to : v).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

// ---------- แถบผลงาน (W/D/L) ขึ้นทีละช่อง ----------
const FORM = { W: { c: "bg-emerald-500", t: "ช" }, D: { c: "bg-slate-500", t: "ส" }, L: { c: "bg-[#D21F3C]", t: "พ" } } as const;
export function FormGuide({ results }: { results: ("W" | "D" | "L")[] }) {
  const [ref, seen] = useInView<HTMLOListElement>(0.6);
  return (
    <ol ref={ref} aria-label="ผลงานล่าสุด" className="flex gap-1.5">
      {results.map((r, i) => (
        <li
          key={i}
          title={r === "W" ? "ชนะ" : r === "D" ? "เสมอ" : "แพ้"}
          className={`${h} flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold text-white transition-[opacity,transform] duration-500 ${fx.ease} ${FORM[r].c} ${seen ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
          style={{ transitionDelay: `${i * 70}ms` }}
        >
          {FORM[r].t}
        </li>
      ))}
    </ol>
  );
}

// ---------- แถบเทียบสถิติ (กว้างตามสัดส่วน ใช้ scaleX) ----------
export function StatBar({ label, value, max, color = "bg-[#D21F3C]" }: { label: string; value: number; max: number; color?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.6);
  return (
    <div ref={ref}>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-white/70">{label}</span>
        <span className={`${h} font-semibold`}>{value}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full origin-left rounded-full transition-transform duration-1000 ${fx.ease} ${color}`} style={{ transform: `scaleX(${seen ? Math.max(0.02, value / max) : 0})` }} />
      </div>
    </div>
  );
}

// ---------- สไลด์ส่วนบน (ข่าวเด่นช้างศึก) ----------
export type HeroSlide = { href: string; image: string; eyebrow: string; title: string; date: string };
export function HeroSlider({ slides, interval = 6500 }: { slides: HeroSlide[]; interval?: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const n = slides.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  useEffect(() => {
    if (paused || reduced || n < 2) return;
    const t = window.setTimeout(() => go(1), interval);
    return () => window.clearTimeout(t);
  }, [i, paused, reduced, n, interval, go]);
  const s = slides[i];
  return (
    <div className="relative isolate min-h-[82svh] overflow-hidden lg:min-h-svh" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} aria-roledescription="carousel">
      {slides.map((sl, k) => (
        <div key={sl.href} aria-hidden={k !== i} className={`absolute inset-0 -z-20 transition-opacity duration-1000 ${fx.ease} ${k === i ? "opacity-100" : "opacity-0"}`}>
          <Image src={sl.image} alt="" fill priority={k === 0} sizes="100vw" className={`object-cover object-[50%_30%] ${k === i ? fx.kenburns : ""}`} />
        </div>
      ))}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#050E1A] via-[#050E1A]/75 to-[#050E1A]/10" />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-transparent to-[#050E1A]/50" />
      <Floodlights className="-z-10" />
      <Embers className="-z-10" />
      {/* แถบแดงเฉียงกวาดผ่านทุกครั้งที่เปลี่ยนข่าว */}
      <span key={`slash-${i}`} aria-hidden className={`${fx.slash} pointer-events-none absolute inset-y-0 left-0 w-[16vw] bg-linear-to-r from-transparent via-[#D21F3C]/55 to-transparent`} />

      <div className="mx-auto flex min-h-[82svh] max-w-7xl flex-col justify-end px-4 pb-14 pt-32 sm:px-6 lg:min-h-svh lg:pb-20">
        <div key={i} className="max-w-2xl">
          <p className={`${fx.rise} flex items-center gap-3 text-sm font-semibold text-[#CDBB7E]`}>
            <span className="relative flex h-2.5 w-2.5">
              <span className={`absolute inline-flex h-full w-full rounded-full bg-[#D21F3C] ${fx.ping}`} />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#D21F3C]" />
            </span>
            {s.eyebrow} · {s.date}
          </p>
          <h2 className={`${h} ${fx.unmask} mt-6 line-clamp-4 text-[1.4rem] font-semibold leading-[1.6] sm:line-clamp-3 sm:text-3xl sm:leading-[1.6] lg:text-[2.1rem] lg:leading-[1.6]`} style={{ animationDelay: "90ms" }}>
            {s.title}
          </h2>
          <Link href={s.href} className={`${fx.rise} mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#D21F3C] px-7 text-sm font-semibold text-white shadow-[0_16px_40px_-14px_rgb(210_31_60/0.9)] transition-colors hover:bg-[#B5172F]`} style={{ animationDelay: "180ms" }}>
            อ่านข่าว <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {n > 1 && (
          <div className="mt-16 flex items-center gap-3">
            <button type="button" onClick={() => go(-1)} aria-label="ข่าวก่อนหน้า" className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="ข่าวถัดไป" className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
              <ArrowRight className="h-5 w-5" />
            </button>
            <ol className="ml-5 flex gap-2.5">
              {slides.map((sl, k) => (
                <li key={sl.href} className="w-9">
                  <button type="button" onClick={() => setI(k)} aria-label={`ข่าวที่ ${k + 1}`} aria-current={k === i} className="group block w-full py-2">
                    <span className="block h-1 overflow-hidden rounded-full bg-white/20">
                      {k === i ? (
                        <span key={i} className={`block h-full bg-white ${reduced || paused ? "" : fx.progress}`} style={{ animationDuration: `${interval}ms` }} />
                      ) : (
                        <span className={`block h-full bg-white transition-transform ${k < i ? "scale-x-100" : "scale-x-0"} origin-left`} />
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <p aria-hidden className={`${h} ml-5 hidden select-none items-baseline gap-2 font-semibold leading-none sm:flex`}>
              <span key={i} className={`${fx.unmask} text-4xl`}>0{i + 1}</span>
              <span className="text-lg text-white/40">/ 0{n}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- แถวเลื่อนแนวนอน (ลากด้วยเมาส์ได้ · ปุ่มเลื่อน · ขอบจาง) ----------
export function Carousel({ children, label, className = "", fade = true }: { children: React.ReactNode; label: string; className?: string; fade?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useLayoutEffect(update, []);
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className={className}>
      <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        onScroll={update}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !ref.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 4) d.moved = true;
          ref.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.preventDefault();
        }}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {fade && <div aria-hidden className={`pointer-events-none absolute -left-4 bottom-4 top-0 w-16 bg-linear-to-r from-[#050E1A] to-transparent transition-opacity sm:-left-6 ${edge.start ? "opacity-0" : "opacity-100"}`} />}
      {fade && <div aria-hidden className={`pointer-events-none absolute -right-4 bottom-4 top-0 w-16 bg-linear-to-l from-[#050E1A] to-transparent transition-opacity sm:-right-6 ${edge.end ? "opacity-0" : "opacity-100"}`} />}
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={() => by(-1)} disabled={edge.start} aria-label="เลื่อนซ้าย" className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-white/25 transition-[background-color,opacity] hover:bg-white hover:text-[#050E1A] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => by(1)} disabled={edge.end} aria-label="เลื่อนขวา" className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-white/25 transition-[background-color,opacity] hover:bg-white hover:text-[#050E1A] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white">
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

// ---------- แท็บ: เส้นใต้เลื่อนตามแท็บ (transform) · เนื้อหาเข้ามาใหม่ทุกครั้งที่สลับ ----------
export function Tabs({ tabs, label }: { tabs: { key: string; label: string; content: React.ReactNode }[]; label: string }) {
  const [active, setActive] = useState(tabs[0]?.key);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const bar = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const b = refs.current[active];
    if (!b || !bar.current) return;
    bar.current.style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth})`;
  }, [active]);
  const cur = tabs.find((t) => t.key === active) ?? tabs[0];
  return (
    <div>
      <div role="tablist" aria-label={label} className="relative -mx-1 flex gap-1 overflow-x-auto border-b border-white/10 px-1 [scrollbar-width:none]">
        {tabs.map((t) => (
          <button
            key={t.key}
            ref={(el) => {
              refs.current[t.key] = el;
            }}
            type="button"
            role="tab"
            aria-selected={t.key === active}
            onClick={() => setActive(t.key)}
            className={`${h} min-h-12 flex-none px-4 text-sm font-semibold uppercase tracking-wide transition-colors duration-150 ${t.key === active ? "text-white" : "text-white/45 hover:text-white/80"}`}
          >
            {t.label}
          </button>
        ))}
        <span ref={bar} aria-hidden className={`absolute bottom-0 left-0 h-[3px] w-px origin-left bg-[#D21F3C] transition-transform duration-300 ${fx.ease}`} />
      </div>
      <div key={cur.key} role="tabpanel" className={`pt-6 ${fx.panelIn}`}>
        {cur.content}
      </div>
    </div>
  );
}

// ---------- ตัวกรองตำแหน่งนักเตะ: เม็ดยาเลื่อนตาม · การ์ดเข้ามาใหม่ทีละใบ ----------
// (หน้าเซิร์ฟเวอร์ส่งการ์ดที่เรนเดอร์แล้วมาพร้อมตำแหน่ง — ส่งฟังก์ชันข้ามมาฝั่งเบราว์เซอร์ไม่ได้)
export function PositionFilter({ groups, items, gridClass }: { groups: { key: string; label: string; count: number }[]; items: { key: string; pos: string; node: React.ReactNode }[]; gridClass: string }) {
  const [active, setActive] = useState("all");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pill = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const b = refs.current[active];
    if (!b || !pill.current) return;
    pill.current.style.transform = `translateX(${b.offsetLeft}px)`;
    pill.current.style.width = `${b.offsetWidth}px`;
  }, [active]);
  return (
    <div>
      <div role="tablist" aria-label="กรองตามตำแหน่ง" className="relative inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/5 p-1 ring-1 ring-white/10 [scrollbar-width:none]">
        <span ref={pill} aria-hidden className={`absolute bottom-1 left-0 top-1 rounded-full bg-[#D21F3C] transition-[transform,width] duration-300 ${fx.ease}`} />
        {groups.map((g) => (
          <button
            key={g.key}
            ref={(el) => {
              refs.current[g.key] = el;
            }}
            type="button"
            role="tab"
            aria-selected={g.key === active}
            onClick={() => setActive(g.key)}
            className={`relative flex min-h-10 flex-none items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${g.key === active ? "text-white" : "text-white/55 hover:text-white"}`}
          >
            {g.label}
            <span className={`rounded-full px-1.5 text-[11px] ${g.key === active ? "bg-white/20" : "bg-white/10"}`}>{g.count}</span>
          </button>
        ))}
      </div>
      <ul key={active} className={`mt-8 ${gridClass}`}>
        {items
          .filter((it) => active === "all" || it.pos === active)
          .map((it, k) => (
            <li key={it.key} className={fx.cardIn} style={{ animationDelay: `${Math.min(k, 12) * 35}ms` }}>
              {it.node}
            </li>
          ))}
      </ul>
    </div>
  );
}
