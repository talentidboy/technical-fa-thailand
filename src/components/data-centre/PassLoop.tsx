"use client";

import { useEffect, useRef } from "react";
import s from "./dkc.module.css";

// กระดานรูปแบบการเล่นที่ขยับได้: บอลวิ่งตามลำดับการผ่านบอลจริงทีละจังหวะ วงแหวนบอกผู้รับ คู่แข่งขยับตามบอล
// ขยับด้วย requestAnimationFrame + setAttribute (ไม่ re-render) · หยุดเมื่อเลื่อนพ้นจอ · ผู้ที่ตั้งค่าลดการเคลื่อนไหวเห็นภาพนิ่ง
// ลำดับคำอธิบาย (steps) แสดงใต้กระดาน ไม่ทับภาพ

type P = [number, number];
export type PassLoopProps = {
  viewBox: string;
  label: string;
  ours: { at: P; n?: string }[];
  theirs: P[];
  /** ลำดับผู้เล่นฝั่งเรา (index ของ ours) ที่บอลวิ่งผ่าน */
  passes: number[];
  /** จุดยิงหลังส่งครั้งสุดท้าย · ไม่ใส่ = ส่งกลับคนแรกวนไปเรื่อยๆ */
  finish?: P;
  /** เครือข่ายการผ่านบอล [ต้นทาง, ปลายทาง, น้ำหนัก 1–3] */
  links?: [number, number, number][];
  /** คู่แข่งขยับเข้าหาบอลแค่ไหน (0–1) และไม่เกินกี่หน่วย */
  follow?: number;
  reach?: number;
  tone: "dark" | "mint";
  steps?: string[];
  /** เริ่มวิ่งหลังเปิดหน้ากี่มิลลิวินาที (ให้ภาพวาดเสร็จก่อน) */
  startDelay?: number;
  /** หน่วยต่อวินาที */
  speed?: number;
  /** ดีเลย์ของการโผล่ผู้เล่น (วินาที) */
  popFrom?: number;
  /** กรอบรอบตัวกระดาน (คำอธิบายจังหวะอยู่นอกกรอบ) */
  frameClassName?: string;
  children?: React.ReactNode;
};

const TONE = {
  dark: {
    us: "#00e7c4",
    usText: "#2d302f",
    them: "#ffffff",
    themFill: "#2d302f",
    ball: "#ffffff",
    ballStroke: "#2d302f",
    pass: "#ffffff",
    ring: "#00e7c4",
    net: "#00e7c4",
  },
  mint: {
    us: "#2d302f",
    usText: "#00e7c4",
    them: "#2d302f",
    themFill: "#ffffff",
    ball: "#ffffff",
    ballStroke: "#2d302f",
    pass: "#2d302f",
    ring: "#2d302f",
    net: "#2d302f",
  },
};

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const HOLD = 520;
const RING = 620;
const REST = 1300;

export function PassLoop({
  viewBox,
  label,
  ours,
  theirs,
  passes,
  finish,
  links = [],
  follow = 0.1,
  reach = 24,
  tone,
  steps,
  startDelay = 2200,
  speed = 260,
  popFrom = 0.6,
  frameClassName,
  children,
}: PassLoopProps) {
  const c = TONE[tone];
  const svgRef = useRef<SVGSVGElement>(null);
  const ballRef = useRef<SVGCircleElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const passRef = useRef<SVGLineElement>(null);
  const oursRef = useRef<(SVGGElement | null)[]>([]);
  const theirsRef = useRef<(SVGGElement | null)[]>([]);
  const stepRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const segRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;

    // ช่วงการเดินของบอล: ส่งระหว่างผู้เล่นตามลำดับ แล้วยิง (หรือวนกลับคนแรก)
    type Leg = {
      from: P;
      to: P;
      toIdx: number | null;
      travel: number;
      hold: number;
      start: number;
    };
    const legs: Leg[] = [];
    let t = 0;
    const seq = finish ? passes : [...passes, passes[0]];
    for (let i = 0; i < seq.length - 1; i++) {
      const from = ours[seq[i]].at;
      const to = ours[seq[i + 1]].at;
      const travel =
        (Math.hypot(to[0] - from[0], to[1] - from[1]) / speed) * 1000;
      legs.push({ from, to, toIdx: seq[i + 1], travel, hold: HOLD, start: t });
      t += travel + HOLD;
    }
    if (finish) {
      const from = ours[seq[seq.length - 1]].at;
      const travel =
        (Math.hypot(finish[0] - from[0], finish[1] - from[1]) / (speed * 1.9)) *
        1000;
      legs.push({
        from,
        to: finish,
        toIdx: null,
        travel,
        hold: REST,
        start: t,
      });
      t += travel + REST;
    }
    const cycle = t;

    let clock = -startDelay;
    let last = performance.now();
    let frame = 0;
    let running = false;
    let shownStep = -1;

    const put = (el: Element | null, x: number, y: number) =>
      el?.setAttribute(
        "transform",
        `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
      );

    const render = () => {
      let bx = ours[seq[0]].at[0];
      let by = ours[seq[0]].at[1];
      let step = 0;
      let ballOpacity = 1;
      const ring = ringRef.current;
      const pass = passRef.current;
      ring?.setAttribute("opacity", "0");
      pass?.setAttribute("opacity", "0");

      if (clock >= 0) {
        const T = clock % cycle;
        const i = legs.findIndex((l) => T < l.start + l.travel + l.hold);
        const leg = legs[i === -1 ? legs.length - 1 : i];
        step = i === -1 ? legs.length - 1 : i;
        const k = Math.min(1, (T - leg.start) / leg.travel);
        if (k < 1) {
          const e = easeInOut(k);
          bx = leg.from[0] + (leg.to[0] - leg.from[0]) * e;
          by = leg.from[1] + (leg.to[1] - leg.from[1]) * e;
          if (pass) {
            pass.setAttribute("x1", String(leg.from[0]));
            pass.setAttribute("y1", String(leg.from[1]));
            pass.setAttribute("x2", bx.toFixed(1));
            pass.setAttribute("y2", by.toFixed(1));
            pass.setAttribute("opacity", "0.9");
          }
        } else {
          [bx, by] = leg.to;
          const held = T - leg.start - leg.travel;
          if (leg.toIdx !== null && ring && held < RING) {
            const r = held / RING;
            ring.setAttribute("cx", String(leg.to[0]));
            ring.setAttribute("cy", String(leg.to[1]));
            ring.setAttribute("r", (15 + r * 17).toFixed(1));
            ring.setAttribute("opacity", (1 - r).toFixed(2));
          }
          // ยิงเข้าแล้ว: บอลจางหายก่อนเริ่มรอบใหม่
          if (leg.toIdx === null)
            ballOpacity = Math.max(0, 1 - held / (leg.hold * 0.8));
        }
      }

      const ball = ballRef.current;
      ball?.setAttribute("cx", bx.toFixed(1));
      ball?.setAttribute("cy", by.toFixed(1));
      ball?.setAttribute("opacity", ballOpacity.toFixed(2));

      // ผู้เล่นฝั่งเราขยับตัวเล็กน้อย (หาพื้นที่) · คู่แข่งเลื่อนเข้าหาบอล
      const w = Math.max(0, clock) / 1000;
      ours.forEach((p, j) =>
        put(
          oursRef.current[j],
          p.at[0] + Math.sin(w * 1.1 + j * 1.7) * 3,
          p.at[1] + Math.cos(w * 0.9 + j * 2.3) * 3,
        ),
      );
      theirs.forEach((p, j) => {
        let dx = (bx - p[0]) * follow;
        let dy = (by - p[1]) * follow;
        const len = Math.hypot(dx, dy);
        if (len > reach) {
          dx = (dx / len) * reach;
          dy = (dy / len) * reach;
        }
        put(theirsRef.current[j], p[0] + dx, p[1] + dy);
      });

      if (steps && step !== shownStep && clock >= 0) {
        shownStep = step;
        if (stepRef.current) stepRef.current.textContent = steps[step] ?? "";
        if (countRef.current)
          countRef.current.textContent = `${step + 1}/${steps.length}`;
        segRef.current.forEach((el, j) =>
          el?.setAttribute("data-on", String(j <= step)),
        );
      }
    };

    const tick = (now: number) => {
      clock += Math.min(64, now - last);
      last = now;
      render();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { threshold: 0.05 },
    );
    io.observe(svg);
    return () => {
      io.disconnect();
      stop();
    };
  }, [ours, theirs, passes, finish, follow, reach, steps, startDelay, speed]);

  const delay = (sec: number) => ({ animationDelay: `${sec}s` });
  const first = ours[passes[0]].at;

  return (
    <div>
      <div className={frameClassName}>
        <svg
          ref={svgRef}
          viewBox={viewBox}
          role="img"
          aria-label={label}
          className="block h-auto w-full"
        >
          {children}
          {links.map(([a, b, wgt], i) => (
            <line
              key={`${a}-${b}`}
              x1={ours[a].at[0]}
              y1={ours[a].at[1]}
              x2={ours[b].at[0]}
              y2={ours[b].at[1]}
              pathLength={1}
              className={s.draw}
              style={delay(popFrom + 0.6 + i * 0.04)}
              stroke={c.net}
              strokeOpacity={0.16 + wgt * 0.1}
              strokeWidth={wgt * 1.6}
              strokeLinecap="round"
            />
          ))}
          <line
            ref={passRef}
            x1={first[0]}
            y1={first[1]}
            x2={first[0]}
            y2={first[1]}
            stroke={c.pass}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="2 7"
            opacity={0}
          />
          {theirs.map((p, i) => (
            <g
              key={`t${i}`}
              ref={(el) => void (theirsRef.current[i] = el)}
              transform={`translate(${p[0]} ${p[1]})`}
            >
              <g className={s.pop} style={delay(popFrom + 0.3 + i * 0.05)}>
                <circle
                  r={10}
                  fill={c.themFill}
                  stroke={c.them}
                  strokeWidth={2.6}
                />
              </g>
            </g>
          ))}
          {ours.map((p, i) => (
            <g
              key={`o${i}`}
              ref={(el) => void (oursRef.current[i] = el)}
              transform={`translate(${p.at[0]} ${p.at[1]})`}
            >
              <g className={s.pop} style={delay(popFrom + i * 0.06)}>
                <circle r={13.5} fill={c.us} />
                {p.n && (
                  <text
                    y={4.6}
                    textAnchor="middle"
                    fontSize={13}
                    fontWeight={700}
                    fill={c.usText}
                    style={{ fontFamily: "var(--font-heading)" }}
                  >
                    {p.n}
                  </text>
                )}
              </g>
            </g>
          ))}
          <circle
            ref={ringRef}
            cx={first[0]}
            cy={first[1]}
            r={15}
            fill="none"
            stroke={c.ring}
            strokeWidth={2.5}
            opacity={0}
          />
          <g className={s.fadeIn} style={delay(popFrom + 0.9)}>
            <circle
              ref={ballRef}
              cx={first[0]}
              cy={first[1]}
              r={6.5}
              fill={c.ball}
              stroke={c.ballStroke}
              strokeWidth={2}
            />
          </g>
        </svg>
      </div>
      {steps && (
        <div className="mt-4" aria-hidden>
          <div className="flex gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                ref={(el) => void (segRef.current[i] = el)}
                data-on={i === 0}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${tone === "dark" ? "bg-dkc-ink/12 data-[on=true]:bg-dkc-mint" : "bg-dkc-ink/15 data-[on=true]:bg-dkc-ink"}`}
              />
            ))}
          </div>
          <p className="mt-3 flex items-baseline gap-3 text-sm text-dkc-ink/75 sm:text-base">
            <span
              ref={countRef}
              className="face-display w-10 flex-none text-lg font-bold text-dkc-ink tabular-nums"
            >
              1/{steps.length}
            </span>
            <span ref={stepRef} className="min-w-0">
              {steps[0]}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
