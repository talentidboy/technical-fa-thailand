"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import fx from "./fa.module.css";

// ชิ้นส่วนเคลื่อนไหวของหน้าแรก FA Thailand (ไม่ใช้ไลบรารีอนิเมชัน — CSS + IntersectionObserver + requestAnimationFrame)
// ขยับเฉพาะ transform / opacity / clip-path · ทุกชิ้นหยุดนิ่งเมื่อเครื่องตั้ง "ลดการเคลื่อนไหว" (prefers-reduced-motion) และเนื้อหาแสดงครบ
const h = display.className;

const RM = "(prefers-reduced-motion: reduce)";
export function useReducedMotion() {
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

function useInView<T extends Element>(threshold = 0.18, rootMargin = "0px 0px -6% 0px") {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, rootMargin]);
  return [ref, on] as const;
}

// เรียก fn ทุกเฟรมเฉพาะตอนที่ el อยู่ในจอ (ประหยัดแบตเตอรี่)
function useFrameWhileVisible(ref: React.RefObject<HTMLElement | null>, fn: () => void, enabled = true) {
  const cb = useRef(fn);
  useEffect(() => {
    cb.current = fn;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let raf = 0;
    let live = false;
    const loop = () => {
      cb.current();
      raf = live ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      live = e.isIntersecting;
      if (live && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [ref, enabled]);
}

// ---------- ปรากฏเมื่อเลื่อนมาถึง ----------
type V = "up" | "fade" | "scale" | "left" | "right" | "clip";
export function Rv({ children, v = "up", delay = 0, className = "" }: { children: React.ReactNode; v?: V; delay?: number; className?: string }) {
  // ตรวจจับที่กล่องนอก (กล่องในอาจถูก clip-path ซ่อนอยู่ ซึ่งเบราว์เซอร์นับว่า "ไม่อยู่ในจอ")
  const [ref, on] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={className}>
      <div data-on={on || undefined} className={`${fx.rv} ${fx[`rv_${v}`]} h-full`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
        {children}
      </div>
    </div>
  );
}

// ---------- หัวข้อที่คำค่อยๆ เลื่อนขึ้นจากใต้เส้น (ตัดคำตามช่องว่าง — ใช้กับหัวข้อสั้นที่เขียนเอง) ----------
export function Split({ text, as: Tag = "h2", className = "", delay = 0, stagger = 90 }: { text: string; as?: "h1" | "h2" | "h3" | "p"; className?: string; delay?: number; stagger?: number }) {
  const [ref, on] = useInView<HTMLHeadingElement>(0.3);
  const words = text.split(" ");
  return (
    <Tag ref={ref} aria-label={text} data-on={on || undefined} className={`${fx.split} ${className}`}>
      {words.map((w, i) => (
        <span key={i}>
          <span aria-hidden className={fx.w}>
            <span className={fx.wi} style={{ "--d": `${delay + i * stagger}ms` } as React.CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

// ---------- ป้ายเล็กเหนือหัวข้อ: เส้นลากออก + ข้อความ ----------
export function Kicker({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  const [ref, on] = useInView<HTMLParagraphElement>(0.5);
  return (
    <p ref={ref} data-on={on || undefined} className={`${fx.kicker} flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] ${light ? "text-[#E3C46B]" : "text-[#9B7F2E]"}`}>
      <span aria-hidden className={`${fx.kickerLine} h-0.5 w-10 flex-none rounded-full ${light ? "bg-[#E3C46B]" : "bg-[#C9A94E]"}`} />
      {children}
    </p>
  );
}

// ---------- ตัวเลขนับขึ้น ----------
export function Count({ to, className = "" }: { to: number; className?: string }) {
  const [ref, on] = useInView<HTMLSpanElement>(0.6);
  const reduced = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on || reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1800);
      setV(Math.round(to * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, reduced, to]);
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {reduced ? to : v}
    </span>
  );
}

// ---------- ปุ่ม/ลิงก์แม่เหล็ก: ขยับตามเมาส์เล็กน้อย ----------
export function Magnetic({ children, strength = 0.3, className = "" }: { children: React.ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.transform = `translate3d(${(e.clientX - r.left - r.width / 2) * strength}px, ${(e.clientY - r.top - r.height / 2) * strength}px, 0)`;
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <span ref={ref} onPointerMove={move} onPointerLeave={leave} className={`${fx.magnetic} inline-block ${className}`}>
      {children}
    </span>
  );
}

// ---------- การ์ดเอียงตามเมาส์ + แสงสะท้อน ----------
export function Tilt({ children, className = "", max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(1000px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateY(-4px)`;
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`${fx.tilt} group relative ${className}`}>
      {children}
      <span aria-hidden className={`${fx.glare} pointer-events-none absolute inset-0 z-20 rounded-[inherit]`} />
    </div>
  );
}

// ---------- เลื่อนช้ากว่าหน้า (parallax) ----------
export function Parallax({ children, speed = 0.12, className = "" }: { children: React.ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useFrameWhileVisible(
    ref,
    () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const c = r.top + r.height / 2 - window.innerHeight / 2;
      el.style.transform = `translate3d(0, ${(-c * speed).toFixed(1)}px, 0)`;
    },
    !reduced,
  );
  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}

// ---------- แถบความคืบหน้าการอ่าน (บนสุดของจอ) ----------
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left scale-x-0 bg-linear-to-r from-[#E3C46B] via-[#F5DD8F] to-[#D21F3C]" />;
}

// ---------- แถบวิ่งไม่รู้จบ (เอียงตามความเร็วการเลื่อนหน้า) ----------
export function Marquee({ children, reverse = false, duration = 40, skew = false, pausable = false, className = "" }: { children: React.ReactNode; reverse?: boolean; duration?: number; skew?: boolean; pausable?: boolean; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const state = useRef({ last: 0, v: 0 });
  useFrameWhileVisible(
    wrap,
    () => {
      const s = state.current;
      const y = window.scrollY;
      const d = s.last ? y - s.last : 0;
      s.last = y;
      s.v += (d - s.v) * 0.12;
      const k = Math.max(-12, Math.min(12, s.v * 0.35));
      inner.current?.style.setProperty("--skew", `${k.toFixed(2)}deg`);
    },
    skew && !reduced,
  );
  return (
    <div ref={wrap} className={`${fx.mqWrap} ${pausable ? fx.mqPausable : ""} overflow-hidden ${className}`}>
      <div ref={inner} className={skew ? fx.skew : undefined}>
        <div className={`${fx.mq} ${reverse ? fx.mqRev : ""}`} style={{ "--dur": `${duration}s` } as React.CSSProperties}>
          <div className="flex flex-none items-center">{children}</div>
          <div aria-hidden className="flex flex-none items-center">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- ส่วนบน: สไลด์ข่าวเด่นเต็มจอ (ภาพกวาดเข้า + ซูมช้า + หัวข่าวเลื่อนขึ้น + แถบเวลาเลื่อนสไลด์) ----------
export type FaSlide = { href: string; image: string; tag: string; date: string; title: string };
export function FaHero({ slides, brand, interval = 7000 }: { slides: FaSlide[]; brand: string; interval?: number }) {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false); // ชี้เมาส์/โฟกัสค้างไว้ = หยุดชั่วคราว
  const reduced = useReducedMotion();
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback(
    (to: number) => {
      const next = (to + n) % n;
      if (next === i) return;
      setPrev(i);
      setI(next);
    },
    [i, n],
  );
  const s = slides[i];
  const stopped = paused || hold || reduced;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="ข่าวเด่น"
      className="relative isolate flex h-[calc(100svh-4.5rem)] min-h-[38rem] flex-col overflow-hidden bg-[#041627] text-white"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
        touch.current = null;
      }}
    >
      {/* ภาพ: สไลด์ใหม่กวาดเข้าจากขวาทับสไลด์เดิม */}
      {slides.map((sl, k) => (
        <div key={sl.href} aria-hidden className={`absolute inset-0 overflow-hidden ${k === i ? `z-[-8] ${prev !== null ? fx.slideIn : ""}` : k === prev ? "z-[-9]" : "z-[-10] opacity-0"}`}>
          <Image src={sl.image} alt="" fill priority={k === 0} sizes="100vw" className={`object-cover ${k === i ? fx.heroZoom : ""}`} />
        </div>
      ))}
      <div className="absolute inset-0 z-[-5] bg-linear-to-t from-[#041627] via-[#041627]/45 to-[#041627]/25" />
      <div className="absolute inset-0 z-[-5] bg-linear-to-r from-[#041627]/85 via-[#041627]/30 to-transparent" />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-8 sm:px-6 sm:pt-10">
        <div className="flex items-start justify-between gap-6">
          <h1 className={`${fx.riseIn} flex max-w-md items-center gap-3 text-sm font-medium text-white/85`}>
            <span aria-hidden className="h-0.5 w-8 flex-none rounded-full bg-[#E3C46B]" />
            {brand}
          </h1>
          {/* ป้ายหมุน: FA THAILAND · SINCE 1916 */}
          <div aria-hidden className={`${fx.riseIn} relative hidden h-28 w-28 flex-none sm:block`} style={{ animationDelay: "200ms" }}>
            <svg viewBox="0 0 100 100" className={`${fx.spin} h-full w-full`}>
              <defs>
                <path id="fa-ring" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
              </defs>
              <text className="fill-white/80 text-[9px] font-semibold uppercase">
                <textPath href="#fa-ring" textLength="236" lengthAdjust="spacing">
                  FA Thailand • Since 1916 •
                </textPath>
              </text>
            </svg>
            <span className={`${h} absolute inset-0 flex items-center justify-center text-2xl font-bold text-[#E3C46B]`}>110</span>
          </div>
        </div>

        <div key={i} className="mt-auto pb-8 sm:pb-10">
          <p className={`${fx.riseIn} flex flex-wrap items-center gap-3 text-sm`}>
            <span className="rounded-full bg-[#E3C46B] px-3 py-1 text-xs font-bold text-[#041627]">{s.tag}</span>
            <span className="text-white/75">{s.date}</span>
          </p>
          <h2 className={`${h} ${fx.titleIn} mt-4 max-w-5xl text-[2.1rem] font-bold leading-[1.12] sm:text-5xl lg:text-6xl xl:text-[4.1rem]`} style={{ "--d": "120ms" } as React.CSSProperties}>
            <Link href={s.href} className="hover:text-[#F5DD8F]">
              {s.title}
            </Link>
          </h2>
          <div className={`${fx.riseIn} mt-7 flex flex-wrap items-center gap-3`} style={{ animationDelay: "380ms" }}>
            <Magnetic>
              <Link href={s.href} className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#E3C46B] py-2 pl-6 pr-2 text-sm font-bold text-[#041627] transition-colors hover:bg-white active:scale-[0.97]">
                อ่านข่าวนี้
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#041627] text-[#E3C46B] transition-transform duration-300 group-hover:rotate-[-45deg]">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </Magnetic>
            <Link href="/news" className="inline-flex min-h-13 items-center rounded-full px-6 text-sm font-semibold ring-1 ring-white/35 backdrop-blur-sm transition-colors hover:bg-white hover:text-[#041627]">
              ข่าวทั้งหมด
            </Link>
          </div>
        </div>
      </div>

      {/* แถบเลือกสไลด์ + เวลา */}
      <div className="border-t border-white/15 bg-[#041627]/40 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-stretch gap-2 px-4 sm:px-6">
          <div className="flex flex-none items-center gap-1.5 py-3 pr-2">
            <button type="button" onClick={() => go(i - 1)} aria-label="ข่าวก่อนหน้า" className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#041627]">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => go(i + 1)} aria-label="ข่าวถัดไป" className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#041627]">
              <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "เล่นสไลด์ต่อ" : "หยุดสไลด์"} className="flex h-10 w-10 items-center justify-center rounded-full text-white/70 transition-colors hover:text-white">
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
          <ol className="grid flex-1 grid-cols-5">
            {slides.map((sl, k) => (
              <li key={sl.href} className="min-w-0">
                <button type="button" onClick={() => go(k)} aria-label={`ข่าวที่ ${k + 1}: ${sl.title}`} aria-current={k === i || undefined} className="group relative flex h-full w-full flex-col justify-center gap-1 px-2 py-3 text-left sm:px-3">
                  <span className="absolute inset-x-2 top-0 h-[3px] overflow-hidden rounded-full bg-white/15 sm:inset-x-3">
                    {k === i && (
                      <span
                        key={`${i}-${prev}`}
                        className={`${fx.prog} block h-full rounded-full bg-[#E3C46B]`}
                        data-paused={stopped || undefined}
                        style={{ "--dur": `${interval}ms` } as React.CSSProperties}
                        onAnimationEnd={() => go(i + 1)}
                      />
                    )}
                  </span>
                  <span className={`${h} text-sm font-bold ${k === i ? "text-[#E3C46B]" : "text-white/45 group-hover:text-white/80"}`}>{String(k + 1).padStart(2, "0")}</span>
                  <span className={`hidden text-xs leading-snug lg:line-clamp-2 ${k === i ? "text-white" : "text-white/50 group-hover:text-white/80"}`}>{sl.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

// ---------- แถวเลื่อนแนวนอนตามการเลื่อนหน้า (ตรึงไว้ระหว่างเลื่อน · จอเล็ก/ลดการเคลื่อนไหว = ปัดแนวนอนตามปกติ) ----------
export function HScroll({ children, label }: { children: React.ReactNode; label: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const o = outer.current;
    const t = track.current;
    if (!o || !t) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const HEAD = 72; // ความสูงหัวเว็บ (sticky)
    let dist = 0;
    let raf = 0;
    let pinned = false;
    const update = () => {
      raf = 0;
      if (!pinned) return;
      const r = o.getBoundingClientRect();
      const range = r.height - (window.innerHeight - HEAD);
      const p = Math.min(1, Math.max(0, (HEAD - r.top) / Math.max(1, range)));
      t.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const measure = () => {
      pinned = mq.matches && !reduced;
      if (!pinned) {
        o.style.height = "";
        t.style.transform = "";
        return;
      }
      dist = Math.max(0, t.scrollWidth - window.innerWidth);
      o.style.height = `${dist + window.innerHeight - HEAD}px`;
      update();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    mq.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      mq.removeEventListener("change", measure);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);
  return (
    <div ref={outer} className="relative">
      <div className="flex flex-col justify-center lg:sticky lg:top-[4.5rem] lg:h-[calc(100svh-4.5rem)] lg:overflow-hidden">
        <div ref={track} role="list" aria-label={label} className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 will-change-transform sm:px-6 lg:snap-none lg:overflow-visible lg:pb-0 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-[10vw]">
          {children}
        </div>
        <div aria-hidden className="mx-auto mt-8 hidden w-full max-w-7xl px-6 lg:block">
          <span className="block h-[3px] overflow-hidden rounded-full bg-white/10">
            <span ref={bar} className="block h-full origin-left scale-x-0 rounded-full bg-linear-to-r from-[#D21F3C] to-[#E3C46B]" />
          </span>
        </div>
      </div>
    </div>
  );
}

// ---------- ไทม์ไลน์ประวัติ: ปีตัวใหญ่ตรึงด้านซ้าย เปลี่ยนตามหมุดหมายที่เลื่อนผ่าน ----------
export function HistoryScroller({ items, media }: { items: { year: string; ce: string; text: string }[]; media: React.ReactNode }) {
  const [a, setA] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setA(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const cur = items[a];
  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-28">
          <div className="hidden lg:block">
            <p className="text-sm font-semibold text-[#9B7F2E]">พ.ศ.</p>
            <p key={a} className={`${h} ${fx.yearIn} text-[9rem] font-bold leading-[0.9] tracking-tight text-[#0C3A5D] xl:text-[11rem]`}>
              {cur.year}
            </p>
            <p className="mt-2 text-sm text-slate-500">ค.ศ. {cur.ce}</p>
            <div className="mt-6 flex gap-1.5" aria-hidden>
              {items.map((it, k) => (
                <span key={it.year} className={`h-1.5 rounded-full transition-all duration-500 ${k === a ? "w-10 bg-[#C9A94E]" : k < a ? "w-4 bg-[#0C3A5D]" : "w-4 bg-[#0C3A5D]/15"}`} />
              ))}
            </div>
          </div>
          <div className="mt-8">{media}</div>
        </div>
      </div>
      <ol className="relative lg:col-span-7">
        <span aria-hidden className="absolute bottom-0 left-[0.6875rem] top-0 w-0.5 rounded-full bg-[#0C3A5D]/10" />
        {items.map((it, k) => (
          <li
            key={it.year}
            ref={(el) => {
              refs.current[k] = el;
            }}
            data-i={k}
            className="relative flex items-center py-6 pl-12 lg:min-h-[52vh] lg:py-0"
          >
            <span aria-hidden className={`absolute left-0 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border-4 transition-all duration-500 ${k <= a ? "scale-100 border-[#C9A94E] bg-[#0C3A5D]" : "scale-75 border-[#0C3A5D]/20 bg-white"}`} />
            <div className={`transition-[opacity,transform] duration-700 ${k === a ? "opacity-100" : "lg:translate-x-2 lg:opacity-35"}`}>
              <p className={`${h} text-4xl font-bold text-[#0C3A5D] lg:hidden`}>{it.year}</p>
              <p className="text-sm font-semibold text-[#9B7F2E]">
                <span className="lg:hidden">ค.ศ. {it.ce}</span>
                <span className="hidden lg:inline">
                  พ.ศ. {it.year} · ค.ศ. {it.ce}
                </span>
              </p>
              <p className={`${h} mt-2 max-w-xl text-2xl font-medium leading-snug text-[#0A2033] sm:text-3xl`}>{it.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------- การ์ดซ้อน: ตรึงทีละใบ ใบก่อนหน้าย่อและมืดลงเมื่อใบถัดไปเลื่อนขึ้นมาทับ ----------
export function StackCards({ children, top = 104, step = 24 }: { children: React.ReactNode[]; top?: number; step?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useFrameWhileVisible(
    wrap,
    () => {
      const cards = wrap.current?.querySelectorAll<HTMLElement>("[data-stack]");
      if (!cards) return;
      cards.forEach((c, k) => {
        const inner = c.firstElementChild as HTMLElement | null;
        const next = cards[k + 1];
        if (!inner || !next) return;
        const r = c.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (next.getBoundingClientRect().top - r.top) / r.height));
        inner.style.transform = `scale(${(1 - p * 0.07).toFixed(4)})`;
        inner.style.filter = `brightness(${(1 - p * 0.4).toFixed(3)})`;
      });
    },
    !reduced,
  );
  return (
    <div ref={wrap} className="space-y-8 lg:space-y-14">
      {children.map((ch, k) => (
        <div key={k} data-stack className="lg:sticky" style={{ top: top + k * step }}>
          <div className="origin-top will-change-transform">{ch}</div>
        </div>
      ))}
    </div>
  );
}
