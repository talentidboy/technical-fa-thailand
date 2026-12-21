import Image from "next/image";
import { display } from "@/components/typefaces/federation";
import type { CsCat } from "@/lib/changsuek-media";

// กราฟิกของหน้า "ทีมชาติ" — ภาพนิ่งทั้งหมด (ผู้ใช้ไม่เอาการเคลื่อนไหวตกแต่ง): เส้นสนาม · ตราในวงกลม · กราฟิกแทนภาพทีม
const h = display.className;

export function PitchLines({ kind = "men", className = "" }: { kind?: CsCat; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 260" fill="none" stroke="currentColor" strokeWidth={1.2} preserveAspectRatio="xMidYMid slice" className={`pointer-events-none ${className}`}>
      {kind === "beach" ? (
        <>
          <path d="M20 40H380V220H20Z" />
          <path d="M20 90q22 12 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0" />
          <path d="M20 170q22 12 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0" />
          <circle cx={200} cy={130} r={26} />
          <path d="M20 105h22v50H20M380 105h-22v50h22" />
        </>
      ) : kind === "futsal" ? (
        <>
          <path d="M20 20H380V240H20Z" />
          <path d="M200 20V240" />
          <circle cx={200} cy={130} r={34} />
          <path d="M20 66a64 64 0 0 1 64 52v24a64 64 0 0 1-64 52" />
          <path d="M380 66a64 64 0 0 0-64 52v24a64 64 0 0 0 64 52" />
        </>
      ) : (
        <>
          <path d="M20 20H380V240H20Z" />
          <path d="M200 20V240" />
          <circle cx={200} cy={130} r={40} />
          <path d="M20 65H82V195H20" />
          <path d="M380 65H318V195H380" />
          <path d="M20 100H44V160H20" />
          <path d="M380 100H356V160H380" />
          <path d="M82 105a34 34 0 0 1 0 50M318 105a34 34 0 0 0 0 50" />
        </>
      )}
    </svg>
  );
}

export function CrestMark({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative aspect-square ${className}`}>
      <span className="absolute inset-0 rounded-full border border-white/10" />
      <span className="absolute inset-[12%] rounded-full border border-[#CDBB7E]/25" />
      <Image src="/changsuek/crest.webp" alt="" width={487} height={640} className="absolute left-1/2 top-[22%] h-[56%] w-auto -translate-x-1/2 drop-shadow-[0_30px_50px_rgb(0_0_0/0.65)]" />
    </div>
  );
}

const ART_BG: Record<CsCat, string> = {
  men: "bg-[radial-gradient(120%_100%_at_15%_0%,#2457a8_0%,#12294a_45%,#081426_100%)]",
  women: "bg-[radial-gradient(120%_100%_at_85%_0%,#a8234a_0%,#4a1538_45%,#0b1024_100%)]",
  futsal: "bg-[radial-gradient(120%_100%_at_15%_100%,#0f8a7e_0%,#0d3a4a_45%,#081426_100%)]",
  beach: "bg-[radial-gradient(120%_100%_at_85%_100%,#c98a2c_0%,#6b3a2a_42%,#0b1426_100%)]",
};
export function TeamArt({ cat, badge }: { cat: CsCat; badge: string }) {
  return (
    <div aria-hidden className={`absolute inset-0 overflow-hidden ${ART_BG[cat]}`}>
      <PitchLines kind={cat} className="absolute inset-0 h-full w-full text-white/20" />
      <span className={`${h} absolute inset-0 flex items-center justify-center font-semibold uppercase leading-none text-white drop-shadow-[0_10px_30px_rgb(0_0_0/0.45)] ${badge.length > 3 ? "text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}`}>{badge}</span>
    </div>
  );
}

// ส่วนบนของหน้าทีมที่ยังไม่มีภาพไดคัดนักเตะ: ป้ายชุดตัวโต (แบบเดียวกับแถวนักเตะ) + ตราทีมชาติวางทับครึ่งล่างของคำ · เส้นปิดด้านล่าง
// ให้ทุกทีมมีหน้าตาส่วนบนแบบเดียวกัน (ชุดใหญ่ชายใช้แถวนักเตะ CsLineup แทนตรา)
export function BadgeCrest({ word }: { word: string }) {
  // มือถือ: คำสั้น (U17) ตัวโตขึ้นไม่ให้ตราบังหมด · คำยาวเล็กลงไม่ให้ล้นจอ
  const size =
    word.length <= 3
      ? { text: "text-[38vw] sm:text-[20vw] xl:text-[14.5rem]", pad: "pt-[24vw] sm:pt-[9vw] xl:pt-[6.5rem]" }
      : word.length <= 6
        ? { text: "text-[24vw] sm:text-[20vw] xl:text-[14.5rem]", pad: "pt-[15vw] sm:pt-[9vw] xl:pt-[6.5rem]" }
        : { text: "text-[17vw] sm:text-[13.5vw] xl:text-[11.5rem]", pad: "pt-[11vw] sm:pt-[6.5vw] xl:pt-[5.5rem]" };
  return (
    <div className={`relative isolate overflow-x-clip ${size.pad}`}>
      <span
        aria-hidden
        className={`${h} absolute inset-x-0 -top-[1.2vw] -z-10 select-none whitespace-nowrap bg-[linear-gradient(to_bottom,rgb(205_187_126/0.55),rgb(205_187_126/0.05)_80%)] bg-clip-text text-center font-semibold uppercase leading-[0.9] text-transparent xl:-top-4 ${size.text}`}
      >
        {word}
      </span>
      <div className="flex h-[min(12rem,36vw)] items-end justify-center sm:h-[min(19rem,25vw)]">
        <Image src="/changsuek/crest.webp" alt="ตราฟุตบอลทีมชาติไทย" width={487} height={640} className="h-full w-auto" />
      </div>
      <div aria-hidden className="mt-10 h-12 border-t border-white/15 sm:h-14" />
    </div>
  );
}
