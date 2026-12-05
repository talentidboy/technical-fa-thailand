"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { display } from "@/components/typefaces/federation";
import type { CsLinePlayer } from "@/lib/changsuek-media";

// แถวนักเตะตัวใหญ่ (ภาพไดคัด) แบบโปสเตอร์ — ภาพนิ่ง
// คำตัวโตอยู่ด้านบน หัวนักเตะทับแค่ครึ่งล่างของคำ (อ่านคำได้) · ชื่อนักเตะอยู่ใต้ภาพเสมอ ไม่ทับตัวนักเตะ (มือถือไม่ต้องชี้)
// ชี้/โฟกัสที่คนไหน คนอื่นหรี่ลง
const h = display.className;
const SLOTS = [
  { size: "h-[80%] z-10", hide: "hidden sm:block" },
  { size: "h-[90%] z-20", hide: "block" },
  { size: "h-full z-30", hide: "block" },
  { size: "h-[90%] z-20", hide: "block" },
  { size: "h-[80%] z-10", hide: "hidden sm:block" },
];
// ภาพจางที่ขอบซ้าย-ขวา และปลายขาจางลงพื้น
const FADE = "[mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent),linear-gradient(to_bottom,black_86%,transparent)] [mask-composite:intersect]";

export function CsLineup({ players, href, word = "CHANGSUEK", priority = false }: { players: CsLinePlayer[]; href: string; word?: string; priority?: boolean }) {
  const [on, setOn] = useState<number | null>(null);
  const short = word.length <= 6;
  return (
    <div className={`relative isolate overflow-x-clip ${short ? "pt-[9vw] xl:pt-[6.5rem]" : "pt-[6.5vw] xl:pt-[5.5rem]"}`}>
      <span
        aria-hidden
        className={`${h} absolute inset-x-0 -top-[1.2vw] -z-10 xl:-top-4 select-none whitespace-nowrap bg-[linear-gradient(to_bottom,rgb(205_187_126/0.55),rgb(205_187_126/0.05)_80%)] bg-clip-text text-center font-semibold uppercase leading-[0.9] text-transparent ${short ? "text-[20vw] xl:text-[14.5rem]" : "text-[13.5vw] xl:text-[11.5rem]"}`}
      >
        {word}
      </span>
      <div className="relative h-[min(15rem,calc((100vw+2.5rem)/1.95))] sm:h-[min(29.5rem,calc((100vw+9.5rem)/3.08))]">
        <ul className="absolute inset-0 flex items-end justify-center">
          {players.slice(0, 5).map((p, i) => (
            <li key={p.name} className={`${SLOTS[i].size} ${SLOTS[i].hide} relative -mx-3 flex-none sm:-mx-5`} style={{ aspectRatio: `${p.w} / ${p.h}` }}>
              <Link
                href={href}
                aria-label={`${p.no ? `เบอร์ ${p.no} ` : ""}${p.name}`}
                onPointerEnter={() => setOn(i)}
                onPointerLeave={() => setOn(null)}
                onFocus={() => setOn(i)}
                onBlur={() => setOn(null)}
                className={`relative block h-full ${on != null && on !== i ? "brightness-[0.45]" : ""}`}
              >
                <Image src={p.src} alt="" fill priority={priority && i === 2} sizes="(min-width: 1024px) 22rem, 40vw" className={`object-contain object-bottom ${FADE}`} />
              </Link>
              {/* ชื่อใต้ภาพของคนนั้นเอง (ไม่ทับตัวนักเตะ) */}
              <span aria-hidden className={`absolute inset-x-0 top-full px-4 pt-3 text-center sm:px-7 sm:pt-4 ${on != null && on !== i ? "opacity-40" : ""}`}>
                {p.no && <span className={`${h} block text-xl font-semibold leading-none text-[#FF4D63] sm:text-3xl`}>{p.no}</span>}
                <span className="mt-1.5 line-clamp-2 block text-xs font-semibold leading-snug text-white/85 sm:text-sm">{p.name}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="h-20 border-t border-white/15 sm:h-24" />
    </div>
  );
}
