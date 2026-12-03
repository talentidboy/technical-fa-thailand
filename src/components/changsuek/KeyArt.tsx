"use client";

import { useRef } from "react";
import Image from "next/image";
import { display } from "@/components/typefaces/federation";
import k from "./keyart.module.css";

// ฉากแบนเนอร์ "CHANGSUEK ฟุตบอลทีมชาติไทย" (ภาพจากแบนเนอร์ทางการของช้างศึก · นักเตะไดคัทแล้วที่ public/changsuek/keyart/)
// ชั้นภาพขยับตามเมาส์คนละระยะ (ยิ่งใกล้ยิ่งขยับมาก) · แสงรังสีหมุน · ดวงอาทิตย์เต้น · สะเก็ดไฟลอย · นักเตะลอยขึ้น + แสงวาบ · ตัวอักษรตกทีละตัว
// children = ปุ่ม/เนื้อหาใต้หัวข้อ · as = แท็กหัวข้อ (หน้าช้างศึกใช้ h1)
const h = display.className;
const WORD = "CHANGSUEK";
// สะเก็ดไฟ: ตำแหน่ง/ขนาด/ความเร็วคำนวณจากลำดับ (ไม่สุ่ม → เซิร์ฟเวอร์กับเบราว์เซอร์ได้ค่าเดียวกัน)
const EMBERS = Array.from({ length: 34 }, (_, i) => {
  const d = 7 + ((i * 13) % 9);
  return { x: (i * 37 + 11) % 100, s: 2 + ((i * 7) % 4), d, dl: -((i * 1.9) % d), dx: ((i * 29) % 60) - 30 };
});

export function ChangsuekKeyArt({ children, as: Tag = "h2", className = "" }: { children?: React.ReactNode; as?: "h1" | "h2"; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const raf = useRef(0);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", mx.toFixed(3));
      el.style.setProperty("--my", my.toFixed(3));
    });
  };
  const leave = () => {
    ref.current?.style.setProperty("--mx", "0");
    ref.current?.style.setProperty("--my", "0");
  };

  return (
    <section ref={ref} onPointerMove={move} onPointerLeave={leave} className={`relative isolate flex min-h-svh items-center overflow-hidden bg-[#0b0502] text-white ${className}`}>
      {/* ท้องฟ้าไฟ */}
      <div aria-hidden className="absolute inset-0 -z-50 bg-[radial-gradient(ellipse_70%_80%_at_32%_58%,#4a1804_0%,#1c0a03_48%,#0b0502_85%)]" />
      <div aria-hidden className={`${k.layer} absolute left-[34%] top-[58%] -z-40 h-[220vmax] w-[220vmax] -translate-x-1/2 -translate-y-1/2`} style={{ "--depth": 4 } as React.CSSProperties}>
        <div className={`${k.rays} h-full w-full`} />
      </div>
      <div aria-hidden className={`${k.layer} absolute left-[34%] top-[54%] -z-30 w-[85vmin] -translate-x-1/2 -translate-y-1/2 lg:w-[62vw]`} style={{ "--depth": 8 } as React.CSSProperties}>
        <Image src="/changsuek/keyart/glow.webp" alt="" width={900} height={715} sizes="62vw" priority className={`${k.glow} h-auto w-full opacity-90 mix-blend-screen [mask-image:radial-gradient(closest-side,#000_35%,transparent)]`} />
      </div>
      <div aria-hidden className={`${k.layer} absolute left-[34%] top-[46%] -z-20 aspect-square w-[60vmin] -translate-x-1/2 -translate-y-1/2 lg:w-[34vw]`} style={{ "--depth": 12 } as React.CSSProperties}>
        <div className={`${k.sun} h-full w-full rounded-full`} />
      </div>
      {/* สะเก็ดไฟ */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {EMBERS.map((e, i) => (
          <span key={i} className={k.ember} style={{ left: `${e.x}%`, "--s": `${e.s}px`, "--d": `${e.d}s`, "--dl": `${e.dl.toFixed(2)}s`, "--dx": `${e.dx}px` } as React.CSSProperties} />
        ))}
      </div>
      {/* ตราช้างศึก */}
      <div aria-hidden className={`${k.layer} absolute right-6 top-24 hidden sm:block lg:right-16 lg:top-28`} style={{ "--depth": 30 } as React.CSSProperties}>
        <Image src="/changsuek/crest.webp" alt="" width={487} height={640} className={`${k.crest} w-14 drop-shadow-[0_10px_30px_rgb(255_120_40/0.45)] lg:w-20`} />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-4 pb-28 pt-28 sm:px-6 lg:grid-cols-12 lg:gap-4 lg:pb-32">
        {/* นักเตะไดคัท */}
        <div className={`${k.layer} relative lg:col-span-7`} style={{ "--depth": 22 } as React.CSSProperties}>
          <div className={k.playersIn}>
            <div className={`${k.float} relative ${k.fade}`}>
              <Image src="/changsuek/keyart/players.webp" alt="นักฟุตบอลทีมชาติไทย ช้างศึก" width={1180} height={815} priority sizes="(min-width: 1024px) 52vw, 100vw" className="h-auto w-full drop-shadow-[0_30px_60px_rgb(0_0_0/0.6)]" />
              <span aria-hidden className={`${k.shine} pointer-events-none absolute inset-0`} />
            </div>
          </div>
        </div>
        {/* ชื่อ + ปุ่ม */}
        <div className={`${k.layer} relative text-center lg:col-span-5 lg:text-left`} style={{ "--depth": 12 } as React.CSSProperties}>
          <p className={`${k.rise} text-xs font-bold tracking-[0.3em] text-[#ffc98f]/80`} style={{ "--dl": "300ms" } as React.CSSProperties}>
            @CHANGSUEK
          </p>
          <Tag aria-label="CHANGSUEK ฟุตบอลทีมชาติไทย" className={`${h} mt-3 [perspective:600px]`}>
            <span aria-hidden className="block whitespace-nowrap text-[3.5rem] font-extrabold leading-[0.95] tracking-tight sm:text-8xl lg:text-[4.1rem] xl:text-[5.3rem]">
              {WORD.split("").map((c, i) => (
                <span key={i} className={k.letter} style={{ "--i": i } as React.CSSProperties}>
                  {c}
                </span>
              ))}
            </span>
            <span aria-hidden className="mt-2 block whitespace-nowrap text-[2.2rem] font-bold leading-[1.15] sm:text-5xl lg:text-[2.6rem] xl:text-[3.3rem]">
              <span className={k.letter} style={{ "--i": WORD.length + 1 } as React.CSSProperties}>
                ฟุตบอลทีมชาติไทย
              </span>
            </span>
          </Tag>
          {children && (
            <div className={`${k.rise} mt-8`} style={{ "--dl": "1500ms" } as React.CSSProperties}>
              {children}
            </div>
          )}
        </div>
      </div>

      {/* ผู้สนับสนุน (จากแบนเนอร์) */}
      <div className={`${k.rise} absolute inset-x-0 bottom-6 px-4 sm:bottom-8`} style={{ "--dl": "1900ms" } as React.CSSProperties}>
        <Image src="/changsuek/keyart/sponsors-v2.webp" alt="ผู้สนับสนุนทีมชาติไทย: BG Sports, AirAsia, Molten, Daikin, Chang, BYD, Warrix, เมืองไทยประกันภัย, TrueVisions NOW" width={1680} height={86} sizes="(min-width: 1024px) 64rem, 100vw" className="mx-auto h-auto w-full max-w-5xl opacity-85" />
      </div>
    </section>
  );
}
