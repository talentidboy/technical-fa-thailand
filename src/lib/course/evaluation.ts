// แบบประเมินวิทยากร — เกณฑ์ชุดเดียวกันทั้งผู้เข้าอบรมและเจ้าหน้าที่ (คะแนน 1-5)
// ไฟล์นี้ไม่แตะฐานข้อมูล ใช้ได้ทั้งฝั่ง server และ client

export const EVAL_CRITERIA = [
  { key: "knowledge", label: "ความรู้และความเชี่ยวชาญในเนื้อหา" },
  { key: "delivery", label: "การถ่ายทอดและการสื่อสาร" },
  { key: "preparation", label: "การเตรียมการสอนและสื่อการสอน" },
  { key: "engagement", label: "การดูแลและให้คำแนะนำผู้เข้าอบรม" },
  { key: "overall", label: "ความพึงพอใจโดยรวม" },
] as const;

export type EvalKey = (typeof EVAL_CRITERIA)[number]["key"];
export type EvalScores = Record<EvalKey, number>;

export const SCORE_LABELS: Record<number, string> = { 1: "ควรปรับปรุง", 2: "พอใช้", 3: "ดี", 4: "ดีมาก", 5: "ดีเยี่ยม" };

export const EVAL_SOURCE: Record<string, string> = { PARTICIPANT: "ผู้เข้าอบรม", STAFF: "เจ้าหน้าที่" };

// คะแนนเฉลี่ยของ 1 แบบประเมิน (5 ข้อ)
export function formScore(e: EvalScores) {
  return EVAL_CRITERIA.reduce((s, c) => s + e[c.key], 0) / EVAL_CRITERIA.length;
}

// สรุปหลายแบบประเมิน: เฉลี่ยรวม + เฉลี่ยรายข้อ (ไม่มีแบบประเมิน = null)
export function summarize(list: EvalScores[]) {
  if (list.length === 0) return null;
  const byKey = Object.fromEntries(EVAL_CRITERIA.map((c) => [c.key, list.reduce((s, e) => s + e[c.key], 0) / list.length])) as EvalScores;
  return { count: list.length, average: list.reduce((s, e) => s + formScore(e), 0) / list.length, byKey };
}

export const fmtScore = (n: number | null | undefined) => (n == null ? "–" : n.toFixed(2));

// อ่านคะแนนจากฟอร์ม (ชื่อช่อง = key) — ต้องครบทุกข้อ 1-5
export function scoresFromForm(fd: FormData, prefix = ""): EvalScores {
  const out = {} as EvalScores;
  for (const c of EVAL_CRITERIA) {
    const n = Number(fd.get(`${prefix}${c.key}`));
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new Error(`กรุณาให้คะแนนข้อ "${c.label}"`);
    out[c.key] = n;
  }
  return out;
}
