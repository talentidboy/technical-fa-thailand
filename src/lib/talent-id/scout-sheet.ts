import { GRADES, posGroup } from "./constants";

// ใบประเมินของสเกาต์ (ตามตาราง FIFA Talent Development Scheme ของสมาคมฯ):
// Talent · PHY · TEC · TAC (เด่น/ดี/เฉยๆ/ไม่ได้) · MEN (เลือกได้หลายข้อ) · Look Like (เลือกตามตำแหน่ง + พิมพ์เอง) · Performance 4–1 · Potential A–D · Comment · Link to video
// Potential เก็บในช่อง grade · Comment ในช่อง note · ที่เหลือเก็บรวมในช่อง attributes (Json) ของ TalentEvaluation

export const MARKS = { S: "เด่น", G: "ดี", N: "เฉยๆ", X: "ไม่ได้" } as const;
export type Mark = keyof typeof MARKS;
export const MARK_ORDER: Mark[] = ["S", "G", "N", "X"];

export const SIDES = [
  { key: "phy", code: "PHY", th: "ร่างกาย", hint: "ความฟิต ความเร็ว ความคล่องตัว ความแข็งแรง" },
  { key: "tec", code: "TEC", th: "เทคนิค", hint: "การส่งบอล การเลี้ยงบอล การยิงประตู การป้องกัน" },
  { key: "tac", code: "TAC", th: "แทคติก", hint: "การตัดสินใจ การเล่นขณะไม่มีบอล" },
] as const;

export const PERFORMANCE: Record<number, string> = { 4: "เด่นสุดในสนาม", 3: "เล่นดีในทีม", 2: "เฉยๆ", 1: "ฟอร์มแย่" };
export const POTENTIAL: Record<string, { short: string; long: (team: string) => string }> = {
  A: { short: "ตัวจริงทีมชาติ", long: (team) => `11 ตัวจริงทีมชาติ ${team}` },
  B: { short: "44 คนที่ดีที่สุด", long: () => "นักเตะมีศักยภาพสูง และน่าจะเป็น 4 คนที่ดีที่สุดในรุ่นอายุในตำแหน่งนั้นๆ" },
  C: { short: "ระดับภูมิภาค", long: () => "นักเตะแสดงให้เห็นถึงศักยภาพและโค้ชควรจะดูเพิ่มเติม แม้ว่าจะแสดงผลงานได้ไม่ดีในวันคัดตัว" },
  D: { short: "ยังไม่ถึงระดับ", long: () => "นักเตะยังไม่ถึงระดับที่ต้องการและไม่มีแนวโน้มที่จะพัฒนาในอนาคตอันใกล้" },
};

// MEN = พฤติกรรมขั้นสูงของนักกีฬา (Elite Behaviours)
export const BEHAVIOURS: Record<string, string> = {
  character: "บุคลิกดี",
  belief: "เชื่อมั่นในตัวเอง",
  emotion: "จัดการอารมณ์ได้",
  commitment: "ตั้งใจฝึกซ้อม",
  success: "อยากประสบความสำเร็จ",
  pressure: "เล่นได้ภายใต้ความกดดัน",
  ethic: "ทุ่มเท ขยัน",
  reflect: "วิเคราะห์ตัวเองได้",
  leader: "เป็นผู้นำ",
  physical: "มีวินัยพัฒนาร่างกาย",
  adapt: "ปรับตัวเก่ง",
  learn: "เรียนรู้ เปิดรับสิ่งใหม่",
  resilience: "ไม่ย่อท้อ",
  team: "ทำงานเป็นทีม",
  perfection: "ใส่ใจความสมบูรณ์แบบ",
};

// Look Like (Style) = จุดเด่นตามตำแหน่ง
export const STYLES: Record<string, { label: string; items: Record<string, string> }> = {
  GK: { label: "ผู้รักษาประตู", items: { gk1: "ใช้เท้าได้ดี แม่นยำ", gk2: "นิ่งภายใต้ความกดดัน", gk3: "สูง", gk4: "สื่อสาร สั่งการ", gk5: "ใช้มือป้องกันประตูได้ดี", gk6: "ดวล 1 ต่อ 1", gk7: "ตัดสินใจดี", gk8: "เข้าใจเกม อ่านเกมตลอด", gk9: "เป็นผู้เล่น Sweeper" } },
  CB: { label: "กองหลัง", items: { cb1: "ภาวะผู้นำ", cb2: "สูงใหญ่ เร็ว แข็งแรง", cb3: "อ่านเกม", cb4: "ลูกกลางอากาศ", cb5: "เกมรับ 1 ต่อ 1", cb6: "สร้างเกมจากด้านหลัง" } },
  FB: { label: "แบ็กริมเส้น", items: { fb1: "เร็ว", fb2: "ฟิต", fb3: "แย่งบอลเก่ง", fb4: "ครอสแม่นยำ", fb5: "อ่านเกมได้ดี" } },
  DM: { label: "กองกลางตัวรับ", items: { dm1: "ตัดเกมได้ ช่วยกองหลัง", dm2: "สร้างเกมจากด้านหลัง", dm3: "จ่ายบอลแม่น สั้น ยาว", dm4: "ครองบอล ไม่เสียง่ายเมื่อโดนเพรส", dm5: "เคลื่อนที่ซัปพอร์ต" } },
  CM: { label: "กองกลาง", items: { cm1: "สร้างสรรค์เกม มีจินตนาการ", cm2: "เลี้ยงบอลทะลุทะลวง", cm3: "ส่งแนวลึก Killer Pass", cm4: "ขยับรับบอล", cm5: "ยิงไกล", cm6: "เสียบอลแล้วกลับมารับเร็ว" } },
  ST: { label: "กองหน้า", items: { st1: "ยิงประตูดี", st2: "เก็บบอลได้", st3: "มีสัญชาตญาณหาตำแหน่งทำประตู", st4: "เพรสซิ่งดี เล่นเกมรับแดนบน", st5: "แข็งแรง", st6: "ตัดสินใจไว เด็ดขาด" } },
  WG: { label: "ปีก", items: { wg1: "เลี้ยง 1 ต่อ 1 ชนะ", wg2: "มีความเร็ว", wg3: "ครอสแม่น", wg4: "ตัดในยิงได้", wg5: "ช่วยเกมรับ", wg6: "วิ่งตัวเปล่า ทำทาง" } },
};
const STYLE_LABEL: Record<string, string> = Object.assign({}, ...Object.values(STYLES).map((s) => s.items));
const BY_POSITION: Record<string, string[]> = { GK: ["GK"], RB: ["FB"], LB: ["FB"], RCB: ["CB"], LCB: ["CB"], CDM: ["DM"], CM: ["CM"], CAM: ["CM"], LW: ["WG"], RW: ["WG"], ST: ["ST"], DF: ["CB", "FB"], MF: ["DM", "CM"], FW: ["ST", "WG"] };
// ชุดจุดเด่นที่ควรแสดงของตำแหน่งนี้ (ไม่รู้ตำแหน่ง = ทุกชุด)
export const stylesFor = (pos: string | null) => BY_POSITION[pos ?? ""] ?? BY_POSITION[posGroup(pos) ?? ""] ?? Object.keys(STYLES);

export type Sheet = {
  grade: string | null;
  watch: boolean;
  note: string;
  talent: string;
  phy: Mark | null;
  tec: Mark | null;
  tac: Mark | null;
  men: string[];
  style: string[];
  look: string;
  perf: number | null;
  video: string;
};
export const EMPTY_SHEET: Sheet = { grade: null, watch: false, note: "", talent: "", phy: null, tec: null, tac: null, men: [], style: [], look: "", perf: null, video: "" };

// ลิงก์คลิป: รับเฉพาะ http(s) · พิมพ์ไม่มี https:// ก็เติมให้ · ไม่ใช่ลิงก์ = null
export function videoUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

// ตรวจค่าทุกช่อง (ใช้ทั้งตอนอ่านจากฐานข้อมูลและตอนรับจากหน้าเว็บ)
export function cleanSheet(raw: unknown): Sheet {
  const x = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof x[k] === "string" ? (x[k] as string).trim().slice(0, max) : "");
  const mark = (k: string) => (typeof x[k] === "string" && Object.hasOwn(MARKS, x[k] as string) ? (x[k] as Mark) : null);
  const list = (k: string, allowed: object) => (Array.isArray(x[k]) ? [...new Set((x[k] as unknown[]).filter((v): v is string => typeof v === "string" && Object.hasOwn(allowed, v)))] : []);
  return {
    grade: (GRADES as readonly unknown[]).includes(x.grade) ? (x.grade as string) : null,
    watch: x.watch === true,
    note: str("note", 2000),
    talent: str("talent", 300),
    phy: mark("phy"),
    tec: mark("tec"),
    tac: mark("tac"),
    men: list("men", BEHAVIOURS),
    style: list("style", STYLE_LABEL),
    look: str("look", 300),
    perf: [1, 2, 3, 4].includes(x.perf as number) ? (x.perf as number) : null,
    video: videoUrl(str("video", 500)) ?? "",
  };
}
export const readSheet = (e?: { grade: string | null; watch: boolean; note: string | null; attributes: unknown } | null): Sheet =>
  e ? cleanSheet({ ...(e.attributes as object | null), grade: e.grade, watch: e.watch, note: e.note ?? "" }) : EMPTY_SHEET;

export const isBlank = (s: Sheet) => !s.grade && !s.watch && !s.perf && !s.phy && !s.tec && !s.tac && !s.men.length && !s.style.length && !s.note && !s.talent && !s.look && !s.video;
// ช่องหลักที่ยังไม่ได้กด (5 ช่อง: PHY TEC TAC Performance Potential) — ที่เหลือไม่บังคับ
export const missing = (s: Sheet) => [...SIDES.filter((k) => !s[k.key]).map((k) => k.th), ...(s.perf ? [] : ["ฟอร์มวันนี้"]), ...(s.grade ? [] : ["ศักยภาพ"])];
// ฟอร์มเฉลี่ย (1–4) ทศนิยม 1 ตำแหน่ง · ไม่มีใครให้ = null
export function averagePerf(sheets: Sheet[]) {
  const v = sheets.flatMap((s) => (s.perf ? [s.perf] : []));
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
}
export const menLabels = (s: Sheet) => s.men.map((k) => BEHAVIOURS[k]);
export const styleLabels = (s: Sheet) => s.style.map((k) => STYLE_LABEL[k]);
