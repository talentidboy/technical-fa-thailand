"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { display } from "@/components/typefaces/federation";
import type { CsLinePlayer } from "@/lib/changsuek-media";

// แถวนักเตะตัวใหญ่ (ภาพไดคัด) — ภาพนิ่ง · ชี้ที่คนไหน คนอื่นหรี่ลงและชื่อขึ้นใต้ภาพ (ไม่ทับตัวนักเตะ)
const h = display.className;
const SLOTS = [
  { size: "h-[78%] z-10", hide: "hidden sm:block" },
  { size: "h-[89%] z-20", hide: "block" },
  { size: "h-full z-30", hide: "block" },
  { size: "h-[89%] z-20", hide: "block" },
  { size: "h-[78%] z-10", hide: "hidden sm:block" },
];

export function CsLineup({ players, href }: { players: CsLinePlayer[]; href: string }) {
  const [on, setOn] = useState<number | null>(null);
  const cur = on != null ? players[on] : null;
  return (
    <div>
      <div className="relative isolate h-[min(15rem,calc((100vw+2.5rem)/1.95))] overflow-hidden sm:h-[min(29.5rem,calc((100vw+9.5rem)/3.08))]">
        {/* คำตัวโตอยู่ "หลัง" นักเตะ */}
        <span aria-hidden className={`${h} absolute inset-x-0 top-[6%] -z-10 select-none whitespace-nowrap text-center text-[13vw] font-semibold uppercase leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(255_255_255/0.16)] xl:text-[11rem]`}>
          CHANGSUEK
        </span>
        <ul className="absolute inset-0 flex items-end justify-center">
          {players.slice(0, 5).map((p, i) => (
            <li key={p.name} className={`${SLOTS[i].size} ${SLOTS[i].hide} relative -mx-3 flex-none sm:-mx-5`} style={{ aspectRatio: `${p.w} / ${p.h}` }}>
              <Link
                href={href}
                aria-label={p.name}
                onPointerEnter={() => setOn(i)}
                onPointerLeave={() => setOn(null)}
                onFocus={() => setOn(i)}
                onBlur={() => setOn(null)}
                className={`relative block h-full ${on != null && on !== i ? "brightness-50" : ""}`}
              >
                <Image src={p.src} alt="" fill sizes="(min-width: 1024px) 22rem, 40vw" className="object-contain object-bottom [mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p aria-live="polite" className="flex h-12 items-center justify-center gap-3 border-t border-white/15 text-sm text-white/55">
        {cur ? (
          <>
            {cur.no && <span className={`${h} text-2xl font-semibold text-[#FF4D63]`}>{cur.no}</span>}
            <span className="text-base font-semibold text-white">{cur.name}</span>
          </>
        ) : (
          <span className="hidden sm:inline">ชี้ที่นักเตะเพื่อดูชื่อ</span>
        )}
      </p>
    </div>
  );
}
