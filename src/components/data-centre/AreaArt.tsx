import type { AreaKey } from "@/lib/data-centre/catalog";
import s from "./dkc.module.css";

// ภาพลายเส้นประจำหมวด (เส้นมิ้นต์บนการ์ดเทาถ่าน) ถูกวาดทีละเส้นเมื่อการ์ดเลื่อนมาถึง (ต้องอยู่ใน <InView>)
// Game Library = กระดานแทคติก · Practice = กรวยซิกแซกกับทางเลี้ยงบอล · High Performance = กราฟชีพจรกับนาฬิกาจับเวลา

const stroke = { fill: "none", stroke: "#00e7c4", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const d = (i: number) => ({ animationDelay: `${0.35 + i * 0.12}s` });

const ART: Record<AreaKey, string[]> = {
  THE_GAME: [
    "M8 10 H112 V78 H8 Z",
    "M60 10 V78",
    "M60 32 A12 12 0 0 1 60 56 A12 12 0 0 1 60 32",
    "M24 24 L32 32 M32 24 L24 32",
    "M24 56 L32 64 M32 56 L24 64",
    "M84 26 A5 5 0 1 1 84 36 A5 5 0 1 1 84 26",
    "M88 54 A5 5 0 1 1 88 64 A5 5 0 1 1 88 54",
    "M38 60 C58 74 72 70 80 60",
    "M74 56 L81 60 L74 65",
  ],
  PRACTICE: [
    "M6 72 H114",
    "M14 72 L20 58 L26 72",
    "M42 72 L48 58 L54 72",
    "M70 72 L76 58 L82 72",
    "M98 72 L104 58 L110 72",
    "M8 40 C22 18 34 62 48 40 C62 18 74 62 88 40 C96 28 104 30 110 36",
    "M104 30 L111 36 L103 40",
    "M14 44 A6 6 0 1 1 14 32 A6 6 0 1 1 14 44",
  ],
  ENVIRONMENT: [
    "M4 48 H30 L38 30 L48 68 L58 18 L66 48 H76",
    "M98 26 A20 20 0 1 1 97.9 26",
    "M98 26 V19 M92 19 H104",
    "M98 46 V34",
    "M98 46 L106 52",
  ],
};

export function AreaArt({ area, className = "" }: { area: AreaKey; className?: string }) {
  return (
    <svg viewBox="0 0 120 84" aria-hidden className={className}>
      {ART[area].map((p, i) => (
        <path key={i} d={p} pathLength={1} className={s.draw} style={d(i)} {...stroke} />
      ))}
    </svg>
  );
}
