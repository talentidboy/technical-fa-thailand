"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { display } from "@/components/typefaces/federation";
import fx from "./cs.module.css";

// ชิ้นส่วนโต้ตอบของหน้าช้างศึก: การ์ดเอียงตามเมาส์ · แถวนักเตะตัวใหญ่ (parallax) · ตัวกรองหน้าเลือกทีม
// ขยับแค่ transform / opacity / filter · ผู้ใช้ที่ตั้งลดการเคลื่อนไหวจะไม่เอียงและไม่เลื่อนตามเมาส์
const h = display.className;
const EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ตั้งค่า --px / --py (ตำแหน่งเมาส์ -0.5..0.5) บนกล่อง ให้ชั้นข้างในใช้เลื่อนตาม
function usePointerVars() {
  const ref = useRef<HTMLDivElement>(null);
  const onPointerMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || still()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const onPointerLeave = () => {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };
  return { ref, onPointerMove, onPointerLeave };
}

// ---------- การ์ดเอียงสามมิติ + แสงสะท้อนตามเมาส์ ----------
export function Tilt({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const p = usePointerVars();
  return (
    <div {...p} className={`group/tilt h-full [perspective:1000px] ${className}`}>
      <div className={`relative h-full transition-transform duration-500 ${EASE} [transform:rotateX(calc(var(--py,0)*-9deg))_rotateY(calc(var(--px,0)*11deg))] motion-reduce:transform-none`}>
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[1.75rem] opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover/tilt:opacity-100"
          style={{ background: "radial-gradient(circle at calc((var(--px,0) + 0.5)*100%) calc((var(--py,0) + 0.5)*100%), rgb(255 255 255 / 0.65), transparent 55%)" }}
        />
      </div>
    </div>
  );
}

// ---------- แถวนักเตะตัวใหญ่ (ภาพไดคัด) ----------
export type CsLinePlayer = { name: string; no: string | null; src: string; w: number; h: number };
const SLOTS = [
  { size: "h-[78%] z-10", depth: 10, hide: "hidden sm:block" },
  { size: "h-[89%] z-20", depth: 18, hide: "block" },
  { size: "h-full z-30", depth: 30, hide: "block" },
  { size: "h-[89%] z-20", depth: 18, hide: "block" },
  { size: "h-[78%] z-10", depth: 10, hide: "hidden sm:block" },
];

export function Lineup({ players, href, word = "CHANGSUEK" }: { players: CsLinePlayer[]; href: string; word?: string }) {
  const p = usePointerVars();
  const [on, setOn] = useState<number | null>(null);
  const cur = on != null ? players[on] : null;
  return (
    <div>
      <div {...p} className="relative isolate h-[min(15rem,calc((100vw+2.5rem)/1.95))] overflow-hidden sm:h-[min(29.5rem,calc((100vw+9.5rem)/3.08))]">
        {/* คำตัวโตอยู่ "หลัง" นักเตะ */}
        <span aria-hidden className={`${h} ${fx.outline} absolute inset-x-0 top-[6%] -z-10 select-none whitespace-nowrap text-center text-[13vw] font-semibold uppercase leading-none [transform:translateX(calc(var(--px,0)*-36px))] transition-transform duration-500 ${EASE} xl:text-[11rem]`}>
          {word}
        </span>
        <span aria-hidden className="absolute bottom-0 left-1/2 -z-10 h-[80%] w-[70%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(210_31_60/0.55),transparent)]" />
        <ul className="absolute inset-0 flex items-end justify-center">
          {players.slice(0, 5).map((pl, i) => {
            const s = SLOTS[i];
            return (
              <li key={pl.name} className={`${s.size} ${s.hide} relative -mx-3 flex-none sm:-mx-5`} style={{ aspectRatio: `${pl.w} / ${pl.h}` }}>
                <div className={`${fx.lineIn} h-full`} style={{ animationDelay: `${120 + Math.abs(i - 2) * 160}ms` }}>
                  <div className={`h-full transition-transform duration-500 ${EASE}`} style={{ transform: `translate3d(calc(var(--px,0) * ${s.depth}px), calc(var(--py,0) * ${s.depth / 3}px), 0)` }}>
                    <Link
                      href={href}
                      aria-label={pl.name}
                      onPointerEnter={() => setOn(i)}
                      onPointerLeave={() => setOn(null)}
                      onFocus={() => setOn(i)}
                      onBlur={() => setOn(null)}
                      className={`relative block h-full origin-bottom transition-[transform,filter] duration-500 ${EASE} hover:scale-[1.06] ${on != null && on !== i ? "brightness-[0.45] saturate-50" : "drop-shadow-[0_20px_30px_rgb(0_0_0/0.55)]"}`}
                    >
                      <Image src={pl.src} alt="" fill sizes="(min-width: 1024px) 22rem, 40vw" className="object-contain object-bottom [mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {/* ชื่อแสดงใต้ภาพ ไม่ทับตัวนักเตะ */}
      <p aria-live="polite" className="flex h-12 items-center justify-center gap-3 border-t border-white/15 text-sm text-white/55">
        {cur ? (
          <span key={cur.name} className={`${fx.panelIn} flex items-center gap-3`}>
            {cur.no && <span className={`${h} text-2xl font-semibold text-[#FF4D63]`}>{cur.no}</span>}
            <span className="text-base font-semibold text-white">{cur.name}</span>
          </span>
        ) : (
          <span className="hidden sm:inline">ชี้ที่นักเตะเพื่อดูชื่อ</span>
        )}
      </p>
    </div>
  );
}

// ---------- ตัวกรองหน้าเลือกทีม: เม็ดเลือกเลื่อนตาม · การ์ดเข้ามาใหม่ทีละใบ · จำหมวดจาก #hash ----------
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export type CsTeamItem = { key: string; cat: string; senior: boolean; node: React.ReactNode };

// ความกว้างของการ์ดบนจอใหญ่ (ตาราง 6 ช่อง): ชุดใหญ่ครึ่งแถว (เหลือใบเดียว = เต็มแถว) · ชุดอื่นแถวละ 3 และขยายใบท้ายไม่ให้แถวแหว่ง
function spanOf(list: CsTeamItem[], it: CsTeamItem) {
  if (it.senior) return list.filter((x) => x.senior).length === 1 ? "sm:col-span-2 lg:col-span-6" : "lg:col-span-3";
  const small = list.filter((x) => !x.senior);
  const n = small.length;
  const k = small.indexOf(it);
  if (n === 1) return "sm:col-span-2 lg:col-span-6";
  if ((n % 3 === 2 && k >= n - 2) || (n % 3 === 1 && k >= n - 4)) return "lg:col-span-3";
  return "lg:col-span-2";
}
export function TeamsFilter({ cats, items }: { cats: { key: string; label: string }[]; items: CsTeamItem[] }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => "");
  const [picked, setPicked] = useState<string | null>(null);
  const want = picked ?? hash;
  const active = cats.some((c) => c.key === want) ? want : "all";
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pill = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const move = () => {
      const b = refs.current[active];
      if (!b || !pill.current) return;
      pill.current.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
      pill.current.style.width = `${b.offsetWidth}px`;
      pill.current.style.height = `${b.offsetHeight}px`;
    };
    move();
    window.addEventListener("resize", move);
    document.fonts?.ready.then(move);
    return () => window.removeEventListener("resize", move);
  }, [active]);
  const list = items.filter((it) => active === "all" || it.cat === active);
  const all = [{ key: "all", label: "ทุกทีม" }, ...cats];
  return (
    <div>
      <div className="flex justify-center">
        <div role="tablist" aria-label="เลือกประเภททีม" className="relative flex max-w-full flex-wrap justify-center gap-1 rounded-[1.75rem] bg-white/5 p-1.5 ring-1 ring-white/10 backdrop-blur-md">
          <span ref={pill} aria-hidden className={`absolute left-0 top-0 rounded-full bg-[#D21F3C] shadow-[0_10px_30px_-10px_rgb(210_31_60/0.9)] transition-[transform,width] duration-500 ${EASE}`} />
          {all.map((c) => (
            <button
              key={c.key}
              ref={(el) => {
                refs.current[c.key] = el;
              }}
              type="button"
              role="tab"
              aria-selected={c.key === active}
              onClick={() => {
                setPicked(c.key);
                window.history.replaceState(null, "", c.key === "all" ? window.location.pathname : `#${c.key}`);
              }}
              className={`relative min-h-11 flex-none whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-200 sm:px-6 ${c.key === active ? "text-white" : "text-white/60 hover:text-white"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <ul key={active} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6">
        {list.map((it, i) => (
          <li key={it.key} className={`${fx.cardIn} ${spanOf(list, it)}`} style={{ animationDelay: `${Math.min(i, 12) * 60}ms` }}>
            {it.node}
          </li>
        ))}
      </ul>
    </div>
  );
}
