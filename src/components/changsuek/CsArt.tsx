import Image from "next/image";
import { display } from "@/components/typefaces/federation";
import type { CsCat } from "@/lib/changsuek-media";
import fx from "./cs.module.css";

// กราฟิกของหน้าช้างศึก (ตกแต่งล้วน — ซ่อนจากโปรแกรมอ่านหน้าจอ): เส้นสนาม · ลำแสงไฟสนาม · ละอองแสง · แถบตัวอักษรวิ่ง · วงแหวนรอบตรา · กราฟิกทีม
const h = display.className;

// เส้นสนามที่ค่อยๆ ถูกวาด: ฟุตบอล / ฟุตซอล / ชายหาด
export function PitchLines({ kind = "men", className = "" }: { kind?: CsCat; className?: string }) {
  const common = { pathLength: 1 } as const;
  return (
    <svg aria-hidden viewBox="0 0 400 260" fill="none" stroke="currentColor" strokeWidth={1.2} preserveAspectRatio="xMidYMid slice" className={`${fx.draw} pointer-events-none ${className}`}>
      {kind === "beach" ? (
        <>
          <path {...common} d="M20 40H380V220H20Z" />
          <path {...common} d="M20 90q22 12 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0" />
          <path {...common} d="M20 170q22 12 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0" />
          <circle {...common} cx={200} cy={130} r={26} />
          <path {...common} d="M20 105h22v50H20M380 105h-22v50h22" />
        </>
      ) : kind === "futsal" ? (
        <>
          <path {...common} d="M20 20H380V240H20Z" />
          <path {...common} d="M200 20V240" />
          <circle {...common} cx={200} cy={130} r={34} />
          <path {...common} d="M20 66a64 64 0 0 1 64 52v24a64 64 0 0 1-64 52" />
          <path {...common} d="M380 66a64 64 0 0 0-64 52v24a64 64 0 0 0 64 52" />
        </>
      ) : (
        <>
          <path {...common} d="M20 20H380V240H20Z" />
          <path {...common} d="M200 20V240" />
          <circle {...common} cx={200} cy={130} r={40} />
          <path {...common} d="M20 65H82V195H20" />
          <path {...common} d="M380 65H318V195H380" />
          <path {...common} d="M20 100H44V160H20" />
          <path {...common} d="M380 100H356V160H380" />
          <path {...common} d="M82 105a34 34 0 0 1 0 50M318 105a34 34 0 0 0 0 50" />
        </>
      )}
    </svg>
  );
}

// ลำแสงไฟสนามสองดวงส่ายช้าๆ จากมุมบน
export function Floodlights({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen ${className}`}>
      {["left-[8%]", "right-[6%]"].map((pos) => (
        <span key={pos} className={`${fx.beam} absolute -top-10 h-[115%] w-[34vw] ${pos} bg-[linear-gradient(to_bottom,rgb(190_215_255/0.22),rgb(190_215_255/0.05)_55%,transparent_80%)] [clip-path:polygon(46%_0,54%_0,100%_100%,0_100%)]`} />
      ))}
    </div>
  );
}

// ละอองแสงทอง-แดงลอยขึ้น (ตำแหน่งคำนวณจากลำดับ จึงเหมือนกันทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์)
export function Embers({ count = 18, className = "" }: { count?: number; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const size = 3 + (i % 4);
        return (
          <span
            key={i}
            className={`${fx.ember} absolute rounded-full ${i % 3 === 0 ? "bg-[#FF5A6E]" : "bg-[#F4E7B5]"}`}
            style={{ left: `${(i * 53) % 100}%`, top: `${35 + ((i * 37) % 62)}%`, width: size, height: size, animationDuration: `${7 + (i % 6)}s`, animationDelay: `${-((i * 1.3) % 11)}s`, boxShadow: "0 0 10px 2px rgb(244 231 181 / 0.45)" }}
          />
        );
      })}
    </div>
  );
}

// แถบตัวอักษรใหญ่วิ่งวน (เอียงเล็กน้อย) ใช้คั่นระหว่างส่วน
export function Marquee({ words, tone = "red", reverse = false, className = "" }: { words: string[]; tone?: "red" | "line"; reverse?: boolean; className?: string }) {
  const row = [...words, ...words, ...words];
  return (
    <div aria-hidden className={`${fx.marqueeWrap} pointer-events-none relative select-none overflow-hidden ${tone === "red" ? "bg-[#D21F3C] py-3 shadow-[0_24px_60px_-30px_rgb(210_31_60/0.9)] sm:py-4" : "border-y border-white/10 py-4"} ${className}`}>
      <div className={`${reverse ? fx.marqueeRev : fx.marquee} flex w-max`}>
        {[0, 1].map((half) => (
          <div key={half} className="flex flex-none items-center">
            {row.map((w, i) => (
              <span key={i} className="flex flex-none items-center">
                <span className={`${h} whitespace-nowrap px-6 text-2xl font-semibold uppercase sm:px-8 sm:text-3xl ${tone === "line" && i % 2 ? fx.outline : tone === "line" ? "text-white/80" : "text-white"}`}>{w}</span>
                <span className={`h-2 w-2 flex-none rotate-45 ${tone === "red" ? "bg-[#F4E7B5]" : "bg-[#D21F3C]"}`} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ตราช้างศึกกลางวงแหวนหมุน
export function CrestRings({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none relative aspect-square ${className}`}>
      <span className="absolute inset-[14%] rounded-full bg-[radial-gradient(closest-side,rgb(210_31_60/0.5),transparent)]" />
      <span className={`${fx.spin} absolute inset-0 rounded-full border border-dashed border-white/20`} />
      <span className={`${fx.spinRev} absolute inset-[9%] rounded-full border border-[#CDBB7E]/30`}>
        <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#CDBB7E] shadow-[0_0_18px_4px_rgb(205_187_126/0.6)]" />
      </span>
      <span className={`${fx.spin} absolute inset-[20%] rounded-full border border-white/10`}>
        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#FF4D63] shadow-[0_0_14px_3px_rgb(255_77_99/0.7)]" />
      </span>
      <Image src="/changsuek/crest.webp" alt="" width={487} height={640} className={`${fx.float} absolute left-1/2 top-[22%] h-[56%] w-auto -translate-x-1/2 drop-shadow-[0_30px_50px_rgb(0_0_0/0.65)]`} />
    </div>
  );
}

// ภาพของชุดที่ไม่มีภาพถ่าย: เส้นสนาม + ป้ายชุดตัวโต
const ART_BG: Record<CsCat, string> = {
  men: "bg-[radial-gradient(120%_100%_at_15%_0%,#2457a8_0%,#12294a_45%,#081426_100%)]",
  women: "bg-[radial-gradient(120%_100%_at_85%_0%,#a8234a_0%,#4a1538_45%,#0b1024_100%)]",
  futsal: "bg-[radial-gradient(120%_100%_at_15%_100%,#0f8a7e_0%,#0d3a4a_45%,#081426_100%)]",
  beach: "bg-[radial-gradient(120%_100%_at_85%_100%,#c98a2c_0%,#6b3a2a_42%,#0b1426_100%)]",
};
export function TeamArt({ cat, badge, className = "" }: { cat: CsCat; badge: string; className?: string }) {
  return (
    <div aria-hidden className={`absolute inset-0 overflow-hidden ${ART_BG[cat]} ${className}`}>
      <PitchLines kind={cat} className="absolute inset-0 h-full w-full text-white/20" />
      <span className="absolute -left-1/4 top-0 h-full w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/[0.07] to-transparent" />
      <span className={`${h} absolute inset-0 flex items-center justify-center font-semibold uppercase leading-none text-white drop-shadow-[0_10px_30px_rgb(0_0_0/0.45)] ${badge.length > 3 ? "text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}`}>{badge}</span>
    </div>
  );
}

// ขีดเฉียงสามขีดใต้หัวข้อ
export function Dashes({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`flex gap-1.5 ${className}`}>
      <span className={`${fx.dash} h-1.5 w-12 bg-[#D21F3C]`} />
      <span className={`${fx.dash} h-1.5 w-5 bg-[#CDBB7E]`} />
      <span className={`${fx.dash} h-1.5 w-2.5 bg-white/40`} />
    </span>
  );
}
