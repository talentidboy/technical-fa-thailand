import { PassLoop } from "./PassLoop";
import s from "./dkc.module.css";

// กระดานสองแผ่นของหน้า Data Knowledge Center
// - HeroBoard: สนามเต็ม 4-3-3 เปิดเกมจากแนวหลังจนจบสกอร์ (7 จังหวะ) บนพื้นเทาถ่าน เส้นสนามมิ้นต์
// - RondoBoard: Rondo 5 ต่อ 2 จากเกมที่ 1 ของหลักสูตร U12 บนพื้นมิ้นต์

const d = (sec: number) => ({ animationDelay: `${sec}s` });

const PITCH_LINES = [
  "M24 24 H656 V416 H24 Z",
  "M340 24 V416",
  "M24 122 H118 V318 H24",
  "M24 176 H52 V264 H24",
  "M118 186 A44 44 0 0 1 118 254",
  "M656 122 H562 V318 H656",
  "M656 176 H628 V264 H656",
  "M562 186 A44 44 0 0 0 562 254",
  "M24 198 H12 V242 H24",
  "M656 198 H668 V242 H656",
];

const HERO_OURS = [
  { at: [52, 220], n: "1" },
  { at: [252, 370], n: "2" },
  { at: [150, 270], n: "4" },
  { at: [150, 170], n: "5" },
  { at: [236, 76], n: "3" },
  { at: [254, 222], n: "6" },
  { at: [376, 292], n: "8" },
  { at: [376, 150], n: "10" },
  { at: [494, 372], n: "7" },
  { at: [540, 226], n: "9" },
  { at: [494, 70], n: "11" },
] satisfies { at: [number, number]; n: string }[];

const HERO_THEIRS: [number, number][] = [
  [628, 220],
  [566, 118],
  [576, 188],
  [576, 258],
  [566, 330],
  [446, 104],
  [462, 186],
  [462, 262],
  [446, 340],
  [312, 188],
  [316, 262],
];

const HERO_LINKS: [number, number, number][] = [
  [0, 2, 3],
  [0, 3, 2],
  [2, 3, 2],
  [2, 5, 3],
  [3, 5, 2],
  [2, 1, 2],
  [3, 4, 2],
  [5, 1, 3],
  [5, 6, 2],
  [5, 7, 2],
  [1, 8, 3],
  [4, 10, 2],
  [8, 6, 3],
  [6, 9, 3],
  [7, 10, 2],
  [7, 9, 1],
  [10, 9, 1],
  [6, 7, 1],
];

const HERO_STEPS = [
  "ผู้รักษาประตูเริ่มเกมสั้นให้เซ็นเตอร์แบ็ก",
  "เซ็นเตอร์แบ็กส่งเข้ากลางให้กองกลางตัวรับ",
  "กองกลางตัวรับเปิดออกข้างให้แบ็กขวาที่ขึ้นมายืนกว้าง",
  "แบ็กขวาส่งขึ้นตรงให้ปีกขวา",
  "ปีกขวาคืนบอลให้กองกลางที่สอดขึ้นมา",
  "กองกลางสอดบอลหลังแนวรับให้กองหน้า",
  "กองหน้าจบสกอร์",
];

export function HeroBoard() {
  return (
    <PassLoop
      frameClassName="rounded-[1.75rem] bg-dkc-ink p-3 sm:p-4"
      viewBox="0 0 680 440"
      label="กระดานแทคติก 4-3-3: เปิดเกมจากแนวหลังด้วยการผ่านบอลสั้น 6 จังหวะจนจบสกอร์"
      ours={HERO_OURS}
      theirs={HERO_THEIRS}
      passes={[0, 2, 5, 1, 8, 6, 9]}
      finish={[664, 210]}
      links={HERO_LINKS}
      follow={0.09}
      reach={22}
      tone="dark"
      startDelay={2600}
      popFrom={0.9}
      steps={HERO_STEPS}
    >
      {PITCH_LINES.map((p, i) => (
        <path
          key={p}
          d={p}
          pathLength={1}
          className={s.draw}
          style={d(0.15 + i * 0.06)}
          fill="none"
          stroke="#00e7c4"
          strokeOpacity={0.5}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
      ))}
      <circle
        cx={340}
        cy={220}
        r={52}
        pathLength={1}
        className={s.draw}
        style={d(0.5)}
        fill="none"
        stroke="#00e7c4"
        strokeOpacity={0.5}
        strokeWidth={2.4}
      />
      {[
        [340, 220],
        [90, 220],
        [590, 220],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r={3}
          fill="#00e7c4"
          fillOpacity={0.6}
          className={s.fadeIn}
          style={d(0.8)}
        />
      ))}
    </PassLoop>
  );
}

// Rondo 5 ต่อ 2: ส่งข้ามวงเป็นรูปดาว ผ่ากลางผู้เล่นคุมสองคนที่ไล่ตามบอล
const R = 126;
const RONDO_OURS = [-90, -18, 54, 126, 198].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return {
    at: [
      Math.round(180 + R * Math.cos(a)),
      Math.round(180 + R * Math.sin(a)),
    ] as [number, number],
  };
});

export function RondoBoard() {
  return (
    <PassLoop
      viewBox="0 0 360 360"
      label="Rondo 5 ต่อ 2: ผู้เล่นรอบวงส่งบอลผ่ากลางผู้เล่นคุมสองคน"
      ours={RONDO_OURS}
      theirs={[
        [166, 170],
        [198, 196],
      ]}
      passes={[0, 2, 4, 1, 3]}
      follow={0.32}
      reach={50}
      tone="mint"
      speed={230}
      startDelay={900}
      popFrom={0.2}
    >
      <rect
        x={22}
        y={22}
        width={316}
        height={316}
        rx={8}
        pathLength={1}
        className={s.draw}
        fill="none"
        stroke="#2d302f"
        strokeOpacity={0.45}
        strokeWidth={2}
      />
      {[
        [22, 22],
        [338, 22],
        [22, 338],
        [338, 338],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x - 8} ${y + 7} L${x} ${y - 9} L${x + 8} ${y + 7} Z`}
          fill="#2d302f"
          className={s.fadeIn}
          style={d(0.3 + i * 0.08)}
        />
      ))}
    </PassLoop>
  );
}
