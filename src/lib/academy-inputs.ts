// รูปแบบการกรอกของแต่ละข้อในใบสมัคร Academy Licensing
// auto = ระบบตรวจจากข้อมูลบุคลากร/ทีมให้ (ไม่ต้องกรอก) · file = แนบไฟล์ (บังคับอย่างน้อย 1 ไฟล์) · form = กรอกตามช่องของข้อนั้น
// คำตอบแบบกรอกเก็บเป็น JSON ในช่อง note ของ academy_evidence ({"v":1,"a":{...}}) — ไม่ต้องเพิ่มคอลัมน์ในฐานข้อมูล
// ข้อความเดิมที่ไม่ใช่ JSON (ใบสมัครก่อนเปลี่ยนรูปแบบ) ยังแสดงให้เห็น แต่ต้องกรอกตามช่องใหม่จึงนับว่าครบ
import type { AcademyLevel } from "./academy";

export type Field =
  | { key: string; type: "text" | "textarea" | "email" | "tel" | "date"; label: string; placeholder?: string; optional?: boolean }
  | { key: string; type: "number"; label: string; unit?: string; min?: number; max?: number; optional?: boolean }
  | { key: string; type: "select"; label: string; options: string[]; optional?: boolean }
  | { key: string; type: "checks"; label: string; options: string[]; optional?: boolean }
  | { key: string; type: "yesno"; label: string; optional?: boolean }
  // ตารางโปรแกรมการแข่งขัน (ตามคำแนะนำการกรอกโปรแกรมแมตช์): 1 แถว = 1 ทีม 1 รายการ
  | { key: string; type: "games"; label: string; optional?: boolean };

export type InputSpec = { mode: "auto" } | { mode: "file"; hint: string } | { mode: "form"; fields: Field[] };

export type GameRow = { team: string; gender: string; event: string; matches: number };
export type Answer = string | string[] | GameRow[];
export type Answers = Record<string, Answer>;

export const GAME_TEAMS = ["U8", "U10", "U12", "U13", "U14", "U15", "U16", "U17", "U18", "U19", "U21"];
export const GAME_GENDERS = ["ชาย", "หญิง", "ผสม"];

const FREQ = ["ทุกสัปดาห์", "ทุก 2 สัปดาห์", "ทุกเดือน", "ทุก 3 เดือน", "ปีละ 2 ครั้ง", "ปีละครั้ง"];
const FUNDING = ["ค่าสมัคร / ค่าเรียน", "ผู้สนับสนุน (สปอนเซอร์)", "สโมสรต้นสังกัด", "หน่วยงานรัฐ / ท้องถิ่น", "สถานศึกษา", "ทุนส่วนตัวของเจ้าของ", "อื่น ๆ"];
type Extra = { placeholder?: string; optional?: boolean };
const t = (key: string, label: string, extra: Extra = {}): Field => ({ key, type: "text", label, ...extra });
const area = (key: string, label: string, extra: Extra = {}): Field => ({ key, type: "textarea", label, ...extra });
const num = (key: string, label: string, unit?: string, min = 0, max?: number): Field => ({ key, type: "number", label, unit, min, max });
const sel = (key: string, label: string, options: string[]): Field => ({ key, type: "select", label, options });
const checks = (key: string, label: string, options: string[]): Field => ({ key, type: "checks", label, options });
const file = (hint: string): InputSpec => ({ mode: "file", hint });
const form = (...fields: Field[]): InputSpec => ({ mode: "form", fields });

type Spec = InputSpec | { byLevel: Partial<Record<AcademyLevel, InputSpec>>; other: InputSpec };

const SPECS: Record<string, Spec> = {
  // ===== หมวด 1 การจัดการและองค์กร =====
  "1.1.1": form(
    num("founded", "ปีที่ก่อตั้ง", "พ.ศ.", 2400, 2700),
    sel("legal", "สถานะของอคาเดมี", ["นิติบุคคล (บริษัท / สมาคม / มูลนิธิ)", "อคาเดมีของสโมสร", "อคาเดมีของโรงเรียน / สถานศึกษา", "ยังไม่เป็นนิติบุคคล"]),
    t("venue", "สถานที่ฝึกซ้อมหลัก", { placeholder: "เช่น สนามกีฬากลางจังหวัด" }),
    area("summary", "ข้อมูลโดยย่อของอคาเดมี", { placeholder: "ลักษณะเด่น จำนวนนักกีฬา กลุ่มอายุที่รับ" }),
  ),
  "1.1.2": form(
    t("owner", "ชื่อผู้เป็นเจ้าของอคาเดมี"),
    sel("ownerType", "ประเภทเจ้าของ", ["บุคคล", "บริษัท / นิติบุคคล", "สโมสรฟุตบอล", "สถานศึกษา"]),
    area("purpose", "จุดประสงค์ในการทำอคาเดมี"),
  ),
  "1.1.3": { byLevel: { BRONZE: { mode: "auto" } }, other: file("สัญญาจ้างหัวหน้าอคาเดมี (ระบบตรวจใบอนุญาตผู้ฝึกสอนจากรายชื่อบุคลากรให้แล้ว)") },
  "1.1.4": {
    byLevel: { GOLD: form(area("philosophy", "ปรัชญาในการทำอคาเดมี"), area("approach", "แนวทางในการพัฒนานักฟุตบอล")) },
    other: form(area("approach", "แนวทางในการพัฒนานักฟุตบอล")),
  },
  "1.2.1": form(
    num("count", "จำนวนเจ้าหน้าที่สนับสนุน", "คน", 1),
    checks("roles", "หน้าที่ที่มีผู้รับผิดชอบ", ["ธุรการ / เลขานุการ", "การเงิน / บัญชี", "ประชาสัมพันธ์ / สื่อ", "ดูแลสนามและอุปกรณ์", "การแพทย์ / กายภาพ", "ประสานงานผู้ปกครอง"]),
  ),
  "1.2.2": form(t("name", "ชื่อ-นามสกุล เลขานุการ"), { key: "phone", type: "tel", label: "เบอร์โทรศัพท์" }, { key: "email", type: "email", label: "อีเมล", optional: true }),
  "1.2.3": file("ผังองค์กรคณะผู้บริหาร (PDF หรือรูปภาพ)"),
  "1.3.1": { mode: "auto" },
  "1.3.2": form(sel("freq", "ความถี่ในการประชุม", FREQ), { key: "last", type: "date", label: "ประชุมครั้งล่าสุด" }, area("topics", "หัวข้อการประชุมโดยสรุป")),
  "1.3.3": file("หลักฐานกิจกรรมพัฒนาศักยภาพเจ้าหน้าที่/ผู้ฝึกสอน (กำหนดการ ภาพกิจกรรม ใบรับรอง)"),
  "1.3.4": file("ข้อตกลงความร่วมมือ (MOU) ในการรับผู้ฝึกสอนเข้าศึกษา/ดูงาน"),
  "1.4.1": file("เอกสารงบประมาณประจำปี"),
  "1.4.2": {
    byLevel: { GOLD: form(num("budget", "งบประมาณดำเนินการต่อปี", "บาท"), area("enough", "ความเพียงพอของงบประมาณ (รายจ่ายหลัก / แผนสำรอง)")) },
    other: form(checks("sources", "แหล่งที่มาของงบประมาณ", FUNDING), area("sponsors", "ผู้สนับสนุนหลัก", { optional: true })),
  },
  "1.4.3": form(checks("sources", "แหล่งที่มาของงบประมาณ", FUNDING), area("sponsors", "ผู้สนับสนุนหลัก", { optional: true })),
  "1.5.1": form(
    num("pitches", "จำนวนสนามที่ใช้ฝึกซ้อม/แข่งขัน", "สนาม", 1),
    sel("size", "ขนาดสนามหลัก", ["มาตรฐาน 11 คน (100–110 × 64–75 ม.)", "ฟุตบอล 7–8 คน", "ฟุตซอล / สนามเล็ก"]),
    sel("surface", "พื้นสนาม", ["หญ้าจริง", "หญ้าเทียม"]),
    sel("own", "การใช้สนาม", ["เป็นเจ้าของ", "เช่า / ใช้ร่วมกับหน่วยงานอื่น"]),
  ),
  "1.5.2": form(
    checks("items", "อุปกรณ์ที่มีเพียงพอ", ["ลูกฟุตบอลตามรุ่นอายุ", "ประตูมาตรฐาน ยึดแน่นหนา", "กรวย / มาร์คเกอร์", "เสื้อเอี๊ยม", "อุปกรณ์ปฐมพยาบาล", "อุปกรณ์ผู้รักษาประตู"]),
    area("safety", "การตรวจและดูแลความปลอดภัยของอุปกรณ์"),
  ),
  "1.5.3": form(num("rooms", "จำนวนห้องพักนักกีฬา", "ห้อง", 1), num("beds", "รองรับนักกีฬาได้", "คน", 1)),
  "1.5.4": form({ key: "gym", type: "yesno", label: "มีห้องฟิตเนส" }, num("offices", "จำนวนห้องทำงานเจ้าหน้าที่", "ห้อง", 1)),
  "1.6.1": { mode: "auto" },
  "1.6.2": { mode: "auto" },

  // ===== หมวด 2 โปรแกรมการฝึกสอน =====
  "2.1.1": form(checks("ages", "ช่วงอายุที่พัฒนา", GAME_TEAMS.slice(0, 10)), area("note", "การแบ่งกลุ่มตามช่วงอายุ", { optional: true })),
  "2.1.2": file("แผนการพัฒนานักฟุตบอลระดับเยาวชน"),
  "2.2.1": form(area("policy", "นโยบายในการคัดเลือกนักฟุตบอล")),
  "2.2.2": form(t("period", "ช่วงเวลาที่เปิดคัดเลือกในแต่ละปี", { placeholder: "เช่น เมษายน และ ตุลาคม" }), area("steps", "ขั้นตอนการคัดเลือก")),
  "2.2.3": file("รายงานข้อมูล/ผลการคัดเลือกนักฟุตบอล"),
  "2.3.1": file("หลักสูตรการฝึกสอน (เนื้อหาและเป้าหมาย)"),
  "2.3.2": file("ตัวอย่างแผนการฝึกซ้อม"),
  "2.3.3": form(num("minutes", "ระยะเวลาฝึกต่อครั้ง", "นาที", 30, 300), area("style", "รูปแบบการฝึกซ้อม")),
  "2.4.1": form({ key: "games", type: "games", label: "โปรแกรมการแข่งขันของแต่ละทีม" }),
  "2.4.2": form(area("fit", "ความเหมาะสมของโปรแกรมการแข่งขันต่อช่วงอายุ")),
  "2.4.3": form(area("guide", "แนวทางการกำหนดจำนวนเกมการแข่งขันของนักฟุตบอล")),
  "2.5.1": form(
    checks("ways", "วิธีให้ข้อเสนอแนะแก่นักฟุตบอล", ["พูดคุยรายบุคคล", "ประชุมทีม", "วิดีโอวิเคราะห์", "เอกสาร / รายงานพัฒนาการ", "กลุ่ม LINE / แอปพลิเคชัน"]),
    sel("freq", "ความถี่", ["หลังการฝึกทุกครั้ง", ...FREQ.slice(0, 4)]),
  ),
  "2.5.2": file("เอกสารการประเมินนักฟุตบอล"),
  "2.6.1": form(
    num("perWeek", "จำนวนการฝึกซ้อมต่อสัปดาห์", "ครั้ง", 2, 14),
    checks("days", "วันที่ฝึกซ้อม", ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"]),
    num("minutes", "ระยะเวลาต่อครั้ง", "นาที", 30, 300),
  ),
  "2.6.2": form(area("plan", "การจัดสรรโปรแกรมการฝึกซ้อมให้เหมาะสมกับนักฟุตบอล")),
  "2.6.3": form(sel("freq", "ความถี่ในการทดสอบสมรรถภาพ", FREQ.slice(3)), area("tests", "รายการทดสอบ", { placeholder: "เช่น วิ่ง 30 เมตร, Yo-Yo test, กระโดดไกล" })),
  "2.7.1": form(area("policy", "นโยบายและขั้นตอนการปล่อยตัวนักกีฬา")),
  "2.7.2": form(sel("freq", "ความถี่ในการประเมินทีมงาน", FREQ.slice(2)), area("method", "วิธีการประเมิน")),
  "2.8.1": form(num("players", "นักฟุตบอลที่ได้รับการคัดเลือก (ทีมชาติ / ภูมิภาค / สโมสรอาชีพ)", "คน"), area("results", "ผลงานและนักฟุตบอลที่ประสบความสำเร็จ")),
  "2.8.2": file("รายงานผลการดำเนินงานประจำปี"),
  "2.8.3": form(num("players", "นักฟุตบอลที่ได้ร่วมฝึก/แข่งกับทีมชุดใหญ่", "คน"), area("detail", "รายละเอียด")),

  // ===== หมวด 3 สุขภาพและสวัสดิการ =====
  "3.1.1": file("ใบรับรองการอบรมปฐมพยาบาลเบื้องต้นของผู้ฝึกสอน"),
  "3.1.2": form(sel("freq", "ความถี่ในการตรวจสุขภาพนักกีฬา", ["ปีละครั้ง", "ปีละ 2 ครั้ง", "ก่อนเริ่มฤดูกาล"]), t("clinic", "สถานพยาบาลที่ตรวจ")),
  "3.1.3": form(
    checks("support", "การสนับสนุนทางการแพทย์ที่มี", ["ชุดปฐมพยาบาลประจำสนาม", "ผู้ดูแลปฐมพยาบาลขณะฝึก/แข่ง", "ข้อตกลงกับโรงพยาบาลใกล้เคียง", "ประกันอุบัติเหตุนักกีฬา", "เครื่อง AED"]),
    t("hospital", "โรงพยาบาล/สถานพยาบาลที่ประสานงาน"),
  ),
  "3.1.4": file("โปรแกรมพัฒนาศักยภาพเพื่อป้องกันอาการบาดเจ็บ"),
  "3.2.1": form(t("who", "ผู้ให้คำแนะนำด้านจิตวิทยา", { placeholder: "เช่น ผู้ฝึกสอน นักจิตวิทยาการกีฬา" }), area("approach", "แนวทางการให้คำแนะนำ")),
  "3.3.1": file("นโยบายการคุ้มครองเยาวชน"),
  "3.3.2": form(area("guide", "การแนะนำหลักการใช้ชีวิตประจำวันแก่นักฟุตบอล")),
  "3.4.1": form(t("school", "สถานศึกษาที่ร่วมมือ"), area("detail", "รูปแบบความร่วมมือ")),
  "3.4.2": file("รายงานผลการศึกษาของนักฟุตบอล"),
  "3.5.1": form(
    checks("channels", "ช่องทางติดต่อผู้ปกครอง", ["กลุ่ม LINE", "Facebook / เพจ", "โทรศัพท์", "ประชุมผู้ปกครอง", "อีเมล", "เว็บไซต์"]),
    sel("freq", "ความถี่ในการสื่อสาร", FREQ.slice(0, 4)),
  ),
  "3.5.2": form(area("partners", "หน่วยงานที่ร่วมมือ (สโมสรท้องถิ่น สมาคมภูมิภาค ทีมชาติเยาวชน สถานศึกษา) และรูปแบบความร่วมมือ")),
  "3.5.3": form(area("events", "กิจกรรมของสมาคมฯ ที่เข้าร่วม/จัด (ชื่อกิจกรรม และวันที่)")),
  "3.5.4": form(num("times", "จำนวนครั้งต่อปี", "ครั้ง", 1), area("topics", "หัวข้อที่ให้ความรู้ผู้ปกครอง")),
  "3.6.1": file("เอกสารบันทึกการเข้าร่วมฝึกซ้อม"),
  "3.6.2": file("หลักการปฏิบัติ (Code of Conduct) ของนักฟุตบอล เจ้าหน้าที่ ผู้ฝึกสอน และผู้ปกครอง"),
  "3.6.3": file("ใบอนุญาตสโมสร (AFC Club Licensing)"),
};

export function inputSpec(code: string, level: AcademyLevel): InputSpec {
  const s = SPECS[code];
  if (!s) return form(area("note", "คำอธิบาย"));
  return "byLevel" in s ? (s.byLevel[level] ?? s.other) : s;
}

export const MODE_LABEL: Record<InputSpec["mode"], string> = { auto: "ระบบตรวจให้", file: "แนบไฟล์", form: "กรอกข้อมูล" };

// อ่านคำตอบ: JSON รุ่นใหม่ → object · ข้อความเดิม → null (ใช้ legacyText)
export function parseAnswers(note: string | null): Answers | null {
  if (!note || note[0] !== "{") return null;
  try {
    const v = JSON.parse(note) as { v?: number; a?: Answers };
    return v && v.v === 1 && v.a && typeof v.a === "object" ? v.a : null;
  } catch {
    return null;
  }
}
export const legacyText = (note: string | null) => (note && !parseAnswers(note) ? note : null);
export const encodeAnswers = (a: Answers) => JSON.stringify({ v: 1, a });

const hasValue = (v: Answer | undefined) => (Array.isArray(v) ? v.length > 0 : !!v && String(v).trim() !== "");

// ช่องที่ยังไม่ได้กรอก (ช่องบังคับ)
export function missingFields(spec: InputSpec, answers: Answers | null): Field[] {
  if (spec.mode !== "form") return [];
  return spec.fields.filter((f) => !f.optional && !hasValue(answers?.[f.key]));
}

// สถานะความครบของข้อ — ใช้ร่วมกันทั้งการแสดงผลและการตรวจก่อนส่ง (ส่งได้เมื่อทุกข้อครบเท่านั้น)
// auto = ผลตรวจจากข้อมูลบุคลากร/ทีม (ต้องผ่าน) · docsOn = ระบบแนบไฟล์เปิดใช้งาน (ถ้าปิด ข้อแบบแนบไฟล์ใช้คำอธิบายแทนได้)
export type ItemState = { filled: boolean; started: boolean; missing: string[] };
export function itemState(spec: InputSpec, e: { note: string | null; docCount: number }, auto: { ok: boolean } | undefined, docsOn: boolean): ItemState {
  const missing: string[] = [];
  if (auto && !auto.ok) missing.push("ข้อมูลบุคลากร/ทีมยังไม่ครบตามเกณฑ์");
  if (spec.mode === "file" && !(e.docCount > 0 || (!docsOn && !!e.note?.trim()))) missing.push(docsOn ? "ไฟล์แนบ" : "คำอธิบาย");
  if (spec.mode === "form") missing.push(...missingFields(spec, parseAnswers(e.note)).map((f) => f.label));
  const started = spec.mode === "auto" ? !!auto : e.docCount > 0 || !!e.note;
  return { filled: missing.length === 0, started, missing };
}

// คำตอบจากฟอร์ม (ชื่อช่อง f_<key>) → ตรวจชนิดข้อมูล · บันทึกบางส่วนได้ (ความครบตรวจตอนส่ง)
export function answersFromForm(spec: InputSpec, formData: FormData): Answers {
  if (spec.mode !== "form") return {};
  const out: Answers = {};
  for (const f of spec.fields) {
    const name = `f_${f.key}`;
    if (f.type === "checks") {
      const vals = formData.getAll(name).map(String).filter((v) => f.options.includes(v));
      if (vals.length) out[f.key] = vals;
      continue;
    }
    if (f.type === "games") {
      let rows: GameRow[] = [];
      try {
        rows = JSON.parse(String(formData.get(name) ?? "[]"));
      } catch {
        throw new Error("ข้อมูลตารางการแข่งขันไม่ถูกต้อง");
      }
      const clean = (Array.isArray(rows) ? rows : [])
        .map((r) => ({ team: String(r.team ?? "").trim(), gender: String(r.gender ?? "").trim(), event: String(r.event ?? "").trim().slice(0, 200), matches: Math.max(0, Math.min(200, Math.round(Number(r.matches) || 0))) }))
        .filter((r) => r.team && r.event && r.matches > 0);
      if (clean.length) out[f.key] = clean;
      continue;
    }
    const raw = String(formData.get(name) ?? "").trim();
    if (!raw) continue;
    if (f.type === "number") {
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error(`“${f.label}” ต้องเป็นตัวเลข`);
      if (f.min != null && n < f.min) throw new Error(`“${f.label}” ต้องไม่น้อยกว่า ${f.min.toLocaleString()}`);
      if (f.max != null && n > f.max) throw new Error(`“${f.label}” ต้องไม่เกิน ${f.max.toLocaleString()}`);
      out[f.key] = String(n);
    } else if (f.type === "select") {
      if (f.options.includes(raw)) out[f.key] = raw;
    } else if (f.type === "yesno") {
      if (raw === "ใช่" || raw === "ไม่ใช่") out[f.key] = raw;
    } else if (f.type === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) throw new Error(`“${f.label}” รูปแบบอีเมลไม่ถูกต้อง`);
      out[f.key] = raw.toLowerCase();
    } else {
      out[f.key] = raw.slice(0, f.type === "textarea" ? 4000 : 300);
    }
  }
  return out;
}

// คำตอบสำหรับแสดงผล (หน้าตรวจของแอดมิน / ใบสมัครที่ส่งแล้ว)
export function answerRows(spec: InputSpec, answers: Answers | null): { label: string; value: string; games?: GameRow[] }[] {
  if (spec.mode !== "form" || !answers) return [];
  return spec.fields
    .filter((f) => hasValue(answers[f.key]))
    .map((f) => {
      const v = answers[f.key];
      if (f.type === "games") {
        const rows = v as GameRow[];
        return { label: f.label, value: `${rows.reduce((n, r) => n + r.matches, 0)} แมตช์`, games: rows };
      }
      if (Array.isArray(v)) return { label: f.label, value: (v as string[]).join(", ") };
      if (f.type === "number") return { label: f.label, value: f.unit === "พ.ศ." ? `พ.ศ. ${v}` : `${Number(v).toLocaleString()}${f.unit ? ` ${f.unit}` : ""}` };
      if (f.type === "date") return { label: f.label, value: new Date(`${v}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }) };
      return { label: f.label, value: String(v) };
    });
}

// รูปแบบ + สถานะความครบของทุกข้อในใบสมัคร (ใช้ทั้งหน้ารวม หน้าหัวข้อ ฉบับเต็ม และตอนกดส่ง)
export function evidenceStates(
  level: AcademyLevel,
  evidence: { criterion: string; note: string | null; docCount: number }[],
  auto: Record<string, { ok: boolean }>,
  docsOn: boolean,
) {
  return new Map(
    evidence.map((e) => {
      const spec = inputSpec(e.criterion, level);
      return [e.criterion, { spec, state: itemState(spec, e, auto[e.criterion], docsOn) }] as const;
    }),
  );
}
