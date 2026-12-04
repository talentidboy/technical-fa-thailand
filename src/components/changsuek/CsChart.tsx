"use client";

import { useEffect, useRef, useState } from "react";
import { Trophy } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import { CountUp } from "./CsMotion";

// กราฟิกสถิติ: วงแหวนสัดส่วน (วาดทีละส่วนเมื่อเลื่อนมาถึง) · แท่นรางวัลสามอันดับ (แท่งพุ่งขึ้น)
const h = display.className;
const EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";

function useSeen<T extends Element>() {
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
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function Donut({ parts, unit }: { parts: { label: string; value: number; color: string }[]; unit: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  const arcs = parts.map((p, i) => ({ ...p, len: (p.value / total) * 100, at: (parts.slice(0, i).reduce((n, x) => n + x.value, 0) / total) * 100 }));
  return (
    <div ref={ref} className="flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
      <div className="relative w-60 flex-none sm:w-64">
        <svg viewBox="0 0 120 120" className="w-full -rotate-90" role="img" aria-label={parts.map((p) => `${p.label} ${p.value} ${unit}`).join(" · ")}>
          <circle cx={60} cy={60} r={50} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth={14} />
          {arcs.map((a, i) => (
            <circle
              key={a.label}
              cx={60}
              cy={60}
              r={50}
              fill="none"
              stroke={a.color}
              strokeWidth={14}
              pathLength={100}
              strokeDasharray={`${seen ? Math.max(0, a.len - 0.8) : 0} 100`}
              strokeDashoffset={-a.at}
              className={`transition-[stroke-dasharray] duration-[1400ms] ${EASE} motion-reduce:transition-none`}
              style={{ transitionDelay: `${i * 260}ms` }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <CountUp to={total} className={`${h} text-4xl font-semibold`} />
          <span className="text-xs text-white/55">{unit}</span>
        </div>
      </div>
      <ul className="w-full space-y-4">
        {arcs.map((a) => (
          <li key={a.label} className="flex items-center gap-3">
            <span className="h-3.5 w-3.5 flex-none rounded-sm" style={{ background: a.color }} />
            <span className="flex-1 text-sm text-white/75">{a.label}</span>
            <span className={`${h} text-2xl font-semibold`}>{a.value.toLocaleString("en-US")}</span>
            <span className="w-12 text-right text-xs text-white/45">{a.len.toFixed(0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ลำดับแท่น: ที่สอง · ที่หนึ่ง · ที่สาม
const STEP = [
  { h: "h-32", bar: "from-slate-300 to-slate-600", delay: 180 },
  { h: "h-48", bar: "from-[#F4E7B5] to-[#9B8740]", delay: 0 },
  { h: "h-24", bar: "from-[#E0A878] to-[#7d4a28]", delay: 340 },
];
export function Podium({ rows }: { rows: { rank: number; name: string; sub: string; value: number }[] }) {
  const [ref, seen] = useSeen<HTMLOListElement>();
  const order = rows.length >= 3 ? [rows[1], rows[0], rows[2]] : rows;
  return (
    <ol ref={ref} className="grid grid-cols-3 items-end gap-2.5 sm:gap-4">
      {order.map((r, i) => (
        <li key={r.name} className="flex min-w-0 flex-col items-center text-center">
          {i === 1 && <Trophy aria-hidden className="mb-3 h-8 w-8 text-[#F4E7B5] drop-shadow-[0_0_14px_rgb(244_231_181/0.7)]" />}
          <p className="text-sm font-semibold leading-snug sm:text-base">{r.name}</p>
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-white/50">{r.sub}</p>
          <p className="mt-3">
            <CountUp to={r.value} className={`${h} text-3xl font-semibold sm:text-4xl`} /> <span className="text-xs text-white/55">ครั้ง</span>
          </p>
          <div className={`mt-3 w-full overflow-hidden rounded-t-2xl ${STEP[i].h}`}>
            <div className={`flex h-full w-full items-start justify-center bg-linear-to-b pt-3 transition-transform duration-1000 ${EASE} motion-reduce:transition-none ${STEP[i].bar} ${seen ? "translate-y-0" : "translate-y-full"}`} style={{ transitionDelay: `${STEP[i].delay}ms` }}>
              <span className={`${h} text-5xl font-semibold text-[#050E1A]`}>{r.rank}</span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
