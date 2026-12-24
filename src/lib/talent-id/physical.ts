import type { Gender } from "./constants";

// ทดสอบสมรรถภาพร่างกาย: รายการทดสอบ เกณฑ์ และคำแนะนำ
// เกณฑ์มาจากไฟล์ Physical_Test_Norms_TalentID_updated.xlsx แถวอายุ 16 ปี แยกชาย/หญิง — ใช้วัดทุกคนทุกอายุ (ตามที่สมาคมฯ กำหนด)

export type Level = "low" | "average" | "high";
export const LEVEL: Record<Level, { label: string; tone: string }> = {
  low: { label: "ควรพัฒนา", tone: "gold" },
  average: { label: "มาตรฐาน", tone: "blue" },
  high: { label: "ดีมาก", tone: "green" },
};

export const TESTS = [
  {
    key: "sitReach",
    name: "ความอ่อนตัว",
    test: "นั่งงอตัวไปข้างหน้า (Sit and Reach)",
    unit: "ซม.",
    min: 0,
    max: 80,
    how: "กล่องมาตรฐาน 23 ซม. ที่ปลายเท้า ยืดค้าง 2 วินาที ไม่เด้งตัว",
    norm: { M: [24, 34], F: [35, 47] },
    low: "ยืดกล้ามเนื้อหลังต้นขา สะโพก และหลังล่างหลังซ้อมทุกครั้ง ท่าละ 30 วินาที 2–3 รอบ อย่างน้อยสัปดาห์ละ 5 วัน",
    average: "ยืดเหยียดหลังซ้อมต่อเนื่อง และเพิ่มท่าเคลื่อนไหวสะโพกก่อนซ้อม เพื่อขยับไปถึงระดับดีมาก",
    high: "รักษาการยืดเหยียดหลังซ้อมไว้ และฝึกความแข็งแรงในช่วงที่ยืดได้สุดควบคู่กัน",
  },
  {
    key: "sitUp",
    name: "กล้ามเนื้อแกนกลาง",
    test: "ซิตอัพ 1 นาที (Sit-up)",
    unit: "ครั้ง",
    int: true,
    min: 0,
    max: 120,
    how: "งอเข่า 90° มีคนจับเท้า นับเฉพาะครั้งที่ทำถูกต้องใน 60 วินาที",
    norm: { M: [43, 55], F: [35, 49] },
    low: "ฝึกแกนกลางสัปดาห์ละ 3 วัน เช่น แพลงก์ เดดบั๊ก และซิตอัพ เริ่มจากจำนวนที่ทำท่าถูกต้องได้ แล้วค่อยเพิ่ม",
    average: "เพิ่มท่าที่ต้องต้านการบิดตัว เช่น แพลงก์ข้าง เพื่อให้ทรงตัวและปะทะได้มั่นคงขึ้น",
    high: "คงการฝึกแกนกลางสัปดาห์ละ 2 วัน และนำไปใช้กับท่าปะทะและการเปลี่ยนทิศทาง",
  },
  {
    key: "pushUp",
    name: "ความแข็งแรงช่วงบน",
    test: "วิดพื้น (Push-up)",
    unit: "ครั้ง",
    int: true,
    min: 0,
    max: 150,
    how: "แบบเต็มตัวทั้งชายและหญิง ลงให้ศอกงอ 90°",
    norm: { M: [30, 46], F: [12, 26] },
    low: "ฝึกวิดพื้นสัปดาห์ละ 3 วัน วันละ 3–4 เซต ถ้ายังทำเต็มตัวไม่ได้ เริ่มจากวางมือบนม้านั่งแล้วค่อยลดความสูง",
    average: "เพิ่มจำนวนต่อเซตทีละ 1–2 ครั้ง และเพิ่มท่าดึง เพื่อให้กล้ามเนื้อหน้าและหลังสมดุลกัน",
    high: "รักษาความแข็งแรงไว้ และเพิ่มท่าออกแรงเร็ว เช่น ทุ่มเมดิซีนบอล โดยมีโค้ชดูแล",
  },
  {
    key: "longJump",
    name: "พลังขา",
    test: "ยืนกระโดดไกล (Standing Long Jump)",
    unit: "ซม.",
    min: 50,
    max: 350,
    how: "กระโดดสองเท้าพร้อมกัน แกว่งแขนได้ วัดถึงส้นเท้าที่ใกล้ที่สุด ใช้ครั้งที่ดีที่สุด",
    norm: { M: [203, 241], F: [157, 191] },
    low: "ฝึกสควอตและลันจ์ด้วยน้ำหนักตัวให้ท่าถูกต้องก่อน แล้วเพิ่มการกระโดดไกลเบาๆ สัปดาห์ละ 2 วัน เน้นลงพื้นนิ่ง",
    average: "เพิ่มกระโดดต่อเนื่อง 3–5 ครั้งต่อเซต พักให้พอระหว่างเซต เพื่อเพิ่มแรงส่งตอนออกตัว",
    high: "ใช้พลังขาให้เป็นประโยชน์กับการออกตัว 5–10 เมตร และดูแลการพักฟื้นให้เพียงพอ",
  },
  {
    key: "arrowhead",
    name: "ความคล่องตัว",
    test: "วิ่งเปลี่ยนทิศทาง (Arrowhead Agility)",
    unit: "วินาที",
    lower: true,
    min: 6,
    max: 20,
    how: "ใช้ค่าเฉลี่ยของข้างซ้ายและขวา ห้ามใช้ผลรวมสองข้าง · น้อยกว่า = ดีกว่า",
    norm: { M: [8.48, 8.05], F: [9.17, 8.76] },
    low: "ฝึกเบรกและเปลี่ยนทิศทางระยะสั้นสัปดาห์ละ 2 วัน ย่อตัวต่ำก่อนเปลี่ยนทิศ และฝึกทั้งสองข้างเท่ากัน",
    average: "ฝึกออกตัวหลังเปลี่ยนทิศให้เร็วขึ้น และเพิ่มการตอบสนองต่อสัญญาณหรือคู่ซ้อม",
    high: "ฝึกเปลี่ยนทิศทางพร้อมบอลและในสถานการณ์ 1 ต่อ 1 เพื่อใช้ความคล่องตัวในเกมจริง",
  },
  {
    key: "cmj",
    name: "พลังระเบิด",
    test: "กระโดดสูง (Countermovement Jump)",
    unit: "ซม.",
    min: 5,
    max: 90,
    how: "มือเท้าสะเอวตลอด วัดด้วย Jump Mat หรือ Force Plate ใช้อุปกรณ์เดิมทุกครั้ง",
    norm: { M: [34.9, 40.1], F: [26.6, 31.9] },
    low: "สร้างพื้นฐานความแข็งแรงขาก่อน แล้วฝึกกระโดดลงพื้นนิ่ง 3 เซต เซตละ 5 ครั้ง สัปดาห์ละ 2 วัน",
    average: "เพิ่มกระโดดเต็มแรงจำนวนน้อยครั้ง พักนาน และฝึกความแข็งแรงขาโดยมีโค้ชดูแล",
    high: "ต่อยอดกับลูกกลางอากาศและการออกตัว ถ้าค่าลดลงกว่าปกติแปลว่าร่างกายอาจล้า ควรพัก",
  },
] as const satisfies readonly {
  key: string;
  name: string;
  test: string;
  unit: string;
  int?: boolean;
  lower?: boolean;
  min: number;
  max: number;
  how: string;
  norm: Record<Gender, readonly [number, number]>;
  low: string;
  average: string;
  high: string;
}[];
export type TestKey = (typeof TESTS)[number]["key"];
export const TEST_KEYS = TESTS.map((t) => t.key);

// ---------- BMI (คัดกรองสุขภาพ ไม่ใช่คะแนนความสามารถ — เกณฑ์ WHO ไม่มีระดับ "ดีมาก") ----------
export const BMI_RANGE: Record<Gender, readonly [number, number]> = { M: [16.7, 23.9], F: [16.3, 24.3] };
export type BmiLevel = "under" | "normal" | "over";
export const BMI_LEVEL: Record<BmiLevel, { label: string; tone: string; text: string }> = {
  under: { label: "ต่ำกว่าเกณฑ์", tone: "gold", text: "กินให้ครบมื้อและเพิ่มของว่างที่มีโปรตีนกับข้าวแป้งหลังซ้อม ถ้าน้ำหนักลดลงเองหรือเหนื่อยง่าย ควรปรึกษาแพทย์หรือนักโภชนาการ" },
  normal: { label: "ปกติ (สุขภาพดี)", tone: "green", text: "น้ำหนักเหมาะกับส่วนสูง กินให้ครบ 5 หมู่ ดื่มน้ำให้พอ และนอน 8–10 ชั่วโมงต่อคืน" },
  over: { label: "สูงกว่าเกณฑ์", tone: "gold", text: "ค่านี้รวมน้ำหนักกล้ามเนื้อด้วย คนที่กล้ามเนื้อมากอาจสูงกว่าเกณฑ์ได้ ไม่ควรอดอาหาร ให้ปรึกษาโค้ชหรือนักโภชนาการก่อนปรับน้ำหนัก" },
};
export const bmiOf = (weightKg: number, heightCm: number) => Math.round((weightKg / (heightCm / 100) ** 2) * 100) / 100;
export function bmiLevel(bmi: number, gender: Gender): BmiLevel {
  const [lo, hi] = BMI_RANGE[gender];
  return bmi < lo ? "under" : bmi > hi ? "over" : "normal";
}

// ---------- รับค่าจากหน้าเว็บ (ตรวจเหมือนกันทั้งในเบราว์เซอร์และบนเซิร์ฟเวอร์) ----------
export type PhysicalValues = { weightKg: number; heightCm: number } & Record<TestKey, number | null>;
export type PhysicalInput = Partial<Record<keyof PhysicalValues, string>>;
const num = (v: unknown) => {
  const s = String(v ?? "")
    .trim()
    .replace(",", ".");
  return s === "" ? null : /^\d+(\.\d+)?$/.test(s) ? Math.round(Number(s) * 100) / 100 : NaN;
};

export function readBody(raw: PhysicalInput) {
  const weightKg = num(raw.weightKg);
  const heightCm = num(raw.heightCm);
  const errors: Partial<Record<keyof PhysicalValues, string>> = {};
  if (weightKg == null || !(weightKg >= 15 && weightKg <= 150)) errors.weightKg = "ใส่น้ำหนัก 15–150 กก.";
  if (heightCm == null || !(heightCm >= 90 && heightCm <= 230)) errors.heightCm = "ใส่ส่วนสูง 90–230 ซม.";
  return { weightKg: weightKg ?? 0, heightCm: heightCm ?? 0, errors };
}

export function readPhysical(raw: PhysicalInput) {
  const { errors, ...body } = readBody(raw);
  const values = { ...body } as PhysicalValues;
  for (const t of TESTS) {
    const v = num(raw[t.key]);
    values[t.key] = v;
    if (v == null) continue;
    if (!(v >= t.min && v <= t.max)) errors[t.key] = `ใส่ค่า ${t.min}–${t.max} ${t.unit}`;
    else if ("int" in t && !Number.isInteger(v)) errors[t.key] = "ใส่เป็นจำนวนเต็ม";
  }
  return { values, errors, filled: TEST_KEYS.filter((k) => values[k] != null).length };
}

// ---------- แปลผล ----------
// ค่าพลัง 1–20: จุดเริ่ม "มาตรฐาน" = 10 · จุดเริ่ม "ดีมาก" = 16 แล้วเทียบสัดส่วน (ต่ำกว่ามาตรฐานไม่เกิน 9 เสมอ)
function rate(value: number, [mid, top]: readonly [number, number], lower: boolean): { level: Level; score: number } {
  const level: Level = lower ? (value > mid ? "low" : value < top ? "high" : "average") : value < mid ? "low" : value >= top ? "high" : "average";
  const s = Math.round(10 + (6 * (value - mid)) / (top - mid));
  const [a, b] = level === "low" ? [1, 9] : level === "average" ? [10, 15] : [16, 20];
  return { level, score: Math.min(b, Math.max(a, s)) };
}

export function analyzePhysical(v: PhysicalValues, gender: Gender) {
  const bmi = bmiOf(v.weightKg, v.heightCm);
  const tests = TESTS.map((t) => {
    const lower = "lower" in t;
    const [mid, top] = t.norm[gender];
    const value = v[t.key];
    const range = lower ? `${top.toFixed(2)}–${mid.toFixed(2)}` : `${mid}–${top % 1 ? (top - 0.1).toFixed(1) : top - 1}`;
    const best = lower ? `ต่ำกว่า ${top.toFixed(2)}` : `${top} ขึ้นไป`;
    const r = value == null ? null : rate(value, [mid, top], lower);
    return { key: t.key, name: t.name, test: t.test, unit: t.unit, lower, value, range, best, level: r?.level ?? null, score: r?.score ?? null, advice: r ? t[r.level] : null };
  });
  const done = tests.filter((t) => t.score != null);
  const score = done.length ? Math.round((done.reduce((a, t) => a + t.score!, 0) / done.length) * 10) / 10 : null;
  return { bmi, bmiLevel: bmiLevel(bmi, gender), tests, score, done: done.length };
}
export type PhysicalResult = ReturnType<typeof analyzePhysical>;

// ค่าล่าสุดของแต่ละรายการ (เรียงใหม่→เก่า) — ทดสอบไม่ครบในครั้งเดียวก็รวมให้
export function latestValues(rows: PhysicalValues[]): PhysicalValues | null {
  if (!rows.length) return null;
  const out = { weightKg: rows[0].weightKg, heightCm: rows[0].heightCm } as PhysicalValues;
  for (const k of TEST_KEYS) out[k] = rows.find((r) => r[k] != null)?.[k] ?? null;
  return out;
}
