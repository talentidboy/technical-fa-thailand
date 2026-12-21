"use client";

import { useRef } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";
import type { CsPlayer } from "@/lib/changsuek";

// การ์ดนักเตะแบบเดียวกันทุกทีม: กรอบแดงช้างศึก · เลขเสื้อตัวโต · ชื่อ/ตำแหน่ง/สังกัดอยู่ใต้กรอบ
// ภาพไดคัด (photo.cut) = ตัวนักเตะโผล่ทะลุขอบบนเมื่อชี้ · ภาพธรรมดา = ภาพอยู่ในกรอบ · ไม่มีภาพ = เงาคนสีขาว + ตราทีมชาติ
// การ์ดเอียงตามเมาส์ (สามมิติ) · ผู้ใช้ที่ตั้งลดการเคลื่อนไหว: ไม่เอียง ไม่มีทรานซิชัน
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E\")";
const EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";
const TOP = "18%"; // ขอบบนของกรอบ (เว้นที่ให้หัวโผล่)

export function PlayerPop({ p, sizes, age, posLabel, font }: { p: CsPlayer; sizes: string; age: number | null; posLabel: string; font: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    for (const k of ["--rx", "--ry"]) el.style.setProperty(k, "0deg");
  };
  const size = p.photo?.size;
  const stats = [age != null && `อายุ ${age}`, p.caps != null && `${p.caps} นัด`, p.goals != null && `${p.goals} ประตู`].filter(Boolean) as string[];

  return (
    <article className="group relative h-full [perspective-origin:50%_85%] [perspective:1100px]">
      <div
        ref={ref}
        onPointerMove={tilt}
        onPointerLeave={reset}
        className={`relative h-full transition-transform duration-500 ${EASE} [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] motion-reduce:transition-none`}
      >
        <div className="relative aspect-4/5 [transform-style:preserve-3d]">
          {/* กรอบ: แดงช้างศึก เนื้อกระดาษ แสงส่อง เลขเสื้อตัวโต */}
          <div
            className={`absolute inset-x-0 bottom-0 overflow-hidden rounded-[1.75rem] bg-[radial-gradient(ellipse_at_50%_8%,#ff4d63_0%,#d21f3c_38%,#8e0d24_78%,#5c0716_100%)] shadow-[0_24px_50px_-26px_rgb(0_0_0/0.85)] ring-1 ring-white/15 transition-shadow duration-500 group-hover:shadow-[0_44px_80px_-30px_rgb(210_31_60/0.75)]`}
            style={{ top: TOP }}
          >
            <span aria-hidden className="absolute inset-0 opacity-45 mix-blend-overlay" style={{ backgroundImage: NOISE }} />
            <span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(120deg,transparent_0_18px,rgb(255_255_255/0.045)_18px_19px)]" />
            <span aria-hidden className="absolute -left-1/4 top-0 h-full w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/10 to-transparent" />
            {p.no && (
              <span aria-hidden className={`${font} absolute -right-1 -top-3 select-none text-[7.5rem] font-semibold leading-none text-white/[0.16] transition-transform duration-700 ${EASE} group-hover:-translate-x-2 group-hover:-translate-y-1`}>
                {p.no}
              </span>
            )}
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-[#3d0410]/70 to-transparent" />
            {/* แสงสะท้อนตามเมาส์ */}
            <span aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(circle at var(--gx,50%) var(--gy,30%), rgb(255 255 255 / 0.28), transparent 48%)" }} />
          </div>

          {p.photo?.cut ? (
            <>
              {/* ตัวนักเตะ: ตัดตามกรอบ · ชี้แล้วเปิดขอบบน + ยกออกมาด้านหน้า */}
              <div
                className={`pointer-events-none absolute inset-0 transition-[clip-path,transform] duration-700 ${EASE} [clip-path:inset(18%_0_0_0_round_1.75rem)] group-hover:[clip-path:inset(-12%_0_0_0_round_1.75rem)] group-hover:[transform:translateZ(70px)] motion-reduce:transition-none`}
              >
                <div className={`absolute inset-x-0 bottom-0 top-[22%] flex origin-bottom justify-center transition-transform duration-700 ${EASE} group-hover:scale-[1.18] motion-reduce:transition-none`}>
                  {/* กล่องเท่าสัดส่วนภาพ → ไล่จางขอบไหล่ซ้าย/ขวาที่ภาพต้นฉบับตัดไว้ ให้กลืนกับกรอบ */}
                  <div className="relative h-full max-w-full drop-shadow-[0_20px_26px_rgb(0_0_0/0.45)]" style={{ aspectRatio: size ? `${size[0]} / ${size[1]}` : "2 / 3" }}>
                    <Image src={p.photo!.src} alt={p.name} fill sizes={sizes} className="object-cover object-bottom [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]" />
                  </div>
                </div>
              </div>
            </>
          ) : p.photo ? (
            /* ภาพธรรมดา: อยู่ในกรอบ ชิดด้านบน */
            <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-[1.75rem]" style={{ top: TOP }}>
              <Image src={p.photo.src} alt={p.name} fill sizes={sizes} className={`object-cover object-top transition-transform duration-700 ${EASE} group-hover:scale-[1.04] motion-reduce:transition-none`} />
            </div>
          ) : (
            /* ไม่มีภาพ: เงาคนสีขาวจางๆ + ตราทีมชาติมุมซ้ายบน */
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden rounded-[1.75rem]" style={{ top: TOP }}>
              <Image src="/changsuek/crest.webp" alt="" width={487} height={640} className="absolute left-4 top-4 w-8 opacity-80" />
              <UserRound className="absolute -bottom-[8%] left-1/2 h-[78%] w-[78%] -translate-x-1/2 text-white/30" strokeWidth={1.1} />
            </div>
          )}

          {p.captain && (
            <span
              title={p.captain === "captain" ? "กัปตันทีม" : "รองกัปตัน"}
              className="absolute right-3 z-10 flex h-8 min-w-8 items-center justify-center rounded-full bg-[#CDBB7E] px-2 text-xs font-bold text-[#050E1A] shadow-lg [transform:translateZ(90px)]"
              style={{ top: `calc(${TOP} + 0.75rem)` }}
            >
              {p.captain === "captain" ? "C" : "VC"}
            </span>
          )}
        </div>

        <div className="relative mt-4 flex items-start gap-3 px-1">
          {p.no && <span className={`${font} hidden text-[2.4rem] sm:block font-semibold leading-[0.85] text-[#D21F3C]`}>{p.no}</span>}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#CDBB7E]">{posLabel}</p>
            <p className={`${font} mt-0.5 text-base font-semibold uppercase leading-snug sm:text-lg`}>{p.name}</p>
            {p.club && <p className="line-clamp-1 text-xs text-white/55">{p.club}</p>}
            {stats.length > 0 && <p className="mt-1 text-[11px] text-white/45">{stats.join(" · ")}</p>}
          </div>
        </div>
      </div>
    </article>
  );
}
