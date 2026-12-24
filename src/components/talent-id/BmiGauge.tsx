"use client";

import { useEffect, useState } from "react";
import type { Gender } from "@/lib/talent-id/constants";
import { BMI_LEVEL, BMI_RANGE, bmiLevel } from "@/lib/talent-id/physical";
import { Pill, tf } from "./TidUi";

// มาตรวัด BMI: เข็มกวาดจากซ้ายไปหยุดที่ค่า พร้อมตัวเลขวิ่งขึ้น (ปิดภาพเคลื่อนไหวในเครื่อง = ขึ้นค่าทันที)
const MIN = 12;
const MAX = 32;
const angle = (v: number) => ((Math.min(MAX, Math.max(MIN, v)) - MIN) / (MAX - MIN)) * 180;
const point = (deg: number, r: number) => {
  const a = ((180 - deg) * Math.PI) / 180;
  return `${(110 + Math.cos(a) * r).toFixed(2)} ${(110 - Math.sin(a) * r).toFixed(2)}`;
};
const arc = (from: number, to: number) => `M ${point(from, 88)} A 88 88 0 0 1 ${point(to, 88)}`;

export function BmiGauge({ bmi, gender, still }: { bmi: number; gender: Gender; still?: boolean }) {
  const [shown, setShown] = useState(still ? bmi : MIN);
  useEffect(() => {
    if (still) return;
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = quick ? 1 : Math.min(1, (now - began) / 1100);
      setShown(MIN + (bmi - MIN) * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [bmi, still]);

  const [lo, hi] = BMI_RANGE[gender];
  const level = BMI_LEVEL[bmiLevel(bmi, gender)];
  const value = still ? bmi : shown;
  const turn = angle(value);
  return (
    <div className="text-center">
      <svg viewBox="0 0 220 122" aria-hidden className="mx-auto w-full max-w-[260px]">
        <path d={arc(0, angle(lo) - 1)} className="fill-none stroke-tid-gold" strokeWidth={14} />
        <path d={arc(angle(lo) + 1, angle(hi) - 1)} className="fill-none stroke-tid-green" strokeWidth={14} />
        <path d={arc(angle(hi) + 1, 180)} className="fill-none stroke-tid-gold" strokeWidth={14} />
        <g transform={`rotate(${turn.toFixed(2)} 110 110)`}>
          <path d="M 38 110 L 110 105 L 110 115 Z" className="fill-tid-text" />
        </g>
        <circle cx={110} cy={110} r={8} className="fill-tid-text" />
      </svg>
      <p className="mt-2 text-sm text-tid-muted">ค่า BMI</p>
      <p aria-hidden className={`${tf} text-4xl font-bold tabular-nums leading-tight`}>
        {value.toFixed(2)}
      </p>
      <p className="sr-only" role="status">
        ค่า BMI {bmi.toFixed(2)} {level.label}
      </p>
      <Pill tone={level.tone} className="mt-1 !text-sm">
        {level.label}
      </Pill>
      <p className="mt-2 text-xs text-tid-muted">
        เกณฑ์ปกติ {lo.toFixed(1)}–{hi.toFixed(1)}
      </p>
    </div>
  );
}
