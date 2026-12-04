"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import fx from "./tid.module.css";

// ชิ้นส่วนที่ขยับได้ของ Talent ID (ไม่ใช้ไลบรารี — CSS + IntersectionObserver + rAF) · เคารพ prefers-reduced-motion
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

function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

// โผล่ขึ้นเมื่อเลื่อนมาถึง · delay (ms) ใช้ไล่จังหวะการ์ดในแถว
export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.15);
  return (
    <div ref={ref} data-in={seen} className={`${fx.reveal} ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}

// กล่องที่ตั้ง data-in เมื่อเห็น — ลูกที่ใช้ fx.bar / fx.draw จะเริ่มขยับ
export function InView({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.25);
  return (
    <div ref={ref} data-in={seen} className={className}>
      {children}
    </div>
  );
}

// ตัวเลขนับขึ้นเมื่อเลื่อนมาถึง
export function CountUp({ to, className = "" }: { to: number; className?: string }) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.5);
  const reduced = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen || reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1300);
      setV(Math.round(to * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, reduced, to]);
  return (
    <span ref={ref} className={className}>
      {(reduced || !seen ? (reduced ? to : 0) : v).toLocaleString("th-TH")}
    </span>
  );
}

// นาฬิกานับถอยหลัง (วัน · ชม. · นาที · วินาที) — ฝั่งเซิร์ฟเวอร์แสดงขีดไว้ก่อน ไม่ให้ค่าเวลาไม่ตรงกันตอน hydrate
function subscribeSecond(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}
const nowSecond = () => Math.floor(Date.now() / 1000);
export function Countdown({ to, className = "", tone = "gold" }: { to: string; className?: string; tone?: "gold" | "dark" }) {
  const now = useSyncExternalStore(subscribeSecond, nowSecond, () => null);
  const end = Math.floor(new Date(to).getTime() / 1000);
  const left = now == null ? null : Math.max(0, end - now);
  const parts: [string, string][] = [
    ["วัน", left == null ? "--" : String(Math.floor(left / 86400))],
    ["ชม.", left == null ? "--" : String(Math.floor((left % 86400) / 3600)).padStart(2, "0")],
    ["นาที", left == null ? "--" : String(Math.floor((left % 3600) / 60)).padStart(2, "0")],
    ["วินาที", left == null ? "--" : String(left % 60).padStart(2, "0")],
  ];
  const box = tone === "gold" ? "bg-[#f2c62e] text-[#151515]" : "bg-black/45 text-white ring-1 ring-white/10";
  return (
    <div className={`grid grid-cols-4 gap-1.5 ${className}`} role="timer" aria-label={left == null ? "นับถอยหลัง" : `เหลือ ${parts.map(([l, v]) => `${v} ${l}`).join(" ")}`}>
      {parts.map(([label, value]) => (
        <div key={label} className={`rounded-lg px-1 py-2 text-center ${box}`}>
          <span className="block text-2xl font-bold leading-none tabular-nums sm:text-3xl">{value}</span>
          <span className="mt-1 block text-[10px] font-semibold opacity-70">{label}</span>
        </div>
      ))}
    </div>
  );
}
