// IDP — แผนพัฒนารายบุคคล (Individual Development Plan) ของนักกีฬา Talent ID · 1 คน 1 แผนต่อปี (season)
// ช่องทั้งหมดอยู่ที่นี่ที่เดียว: ฟอร์มนักกีฬา · หน้าโค้ช · เอกสารพิมพ์ · ไฟล์ Excel ใช้ชื่อและชนิดจากรายการนี้
// who: player = นักกีฬากรอก (โค้ชแก้ได้) · coach = โค้ชกรอก · private = บันทึกส่วนตัวของโค้ช (ไม่ออกเอกสารพิมพ์ ไม่ให้นักกีฬาเห็น)

export type IdpWho = "player" | "coach" | "private";
export type IdpType = "text" | "textarea" | "number" | "select" | "multi" | "rating" | "url";
export type IdpField = { key: string; label: string; who: IdpWho; type: IdpType; group: string; options?: readonly string[]; hint?: string };

export const IDP_STATUS = {
  DRAFT: { label: "ร่าง · นักกีฬายังไม่ส่ง", short: "ร่าง", tone: "slate" },
  SUBMITTED: { label: "ส่งแล้ว · รอโค้ชตรวจ", short: "รอโค้ชตรวจ", tone: "gold" },
  REVIEWED: { label: "โค้ชตรวจแล้ว", short: "ตรวจแล้ว", tone: "green" },
} as const;
export type IdpStatus = keyof typeof IDP_STATUS;
export const isIdpStatus = (s: unknown): s is IdpStatus => typeof s === "string" && s in IDP_STATUS;

// ปีของแผน = ปี ค.ศ. ปัจจุบัน (เวลาไทย) · แผนปีก่อนยังเปิดดู/พิมพ์ได้
export const currentSeason = () => Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Bangkok", year: "numeric" }));

export const AGE_GROUPS = ["U13", "U14", "U15", "U16", "U17", "U18", "U19", "U20", "U21", "U23"] as const;

// ตำแหน่งละเอียด (แบบฟอร์ม IDP เดิม) — ฐานข้อมูลนักกีฬาเก็บแค่ GK/DF/MF/FW
export const IDP_ROLES = [
  "GK · ผู้รักษาประตู",
  "RB · แบ็กขวา",
  "LB · แบ็กซ้าย",
  "RCB · เซ็นเตอร์ขวา",
  "LCB · เซ็นเตอร์ซ้าย",
  "CDM · กองกลางตัวรับ",
  "CM · กองกลาง",
  "CAM · กองกลางตัวรุก",
  "RM · กองกลางขวา",
  "LM · กองกลางซ้าย",
  "RW · ปีกขวา",
  "LW · ปีกซ้าย",
  "SS · กองหน้าตัวที่สอง",
  "ST · กองหน้าตัวเป้า",
] as const;

// ระดับที่โค้ชให้ (Consistently Strong / Satisfactory Level / Needs Attention)
export const RATINGS = ["โดดเด่นสม่ำเสมอ", "อยู่ในเกณฑ์", "ต้องเร่งพัฒนา"] as const;
export const RATING_TONE: Record<string, string> = { โดดเด่นสม่ำเสมอ: "green", อยู่ในเกณฑ์: "gold", ต้องเร่งพัฒนา: "red" };

// KEEP / START / STOP 5 สถานการณ์ — คีย์ช่อง <key>_keep/_start/_stop · ระดับของโค้ช eval_<rating>_rating/_comments
export const KSS_AREAS = [
  { key: "ball", rating: "ball", title: "เมื่อฉันมีบอล", sub: "การตัดสินใจ การเลี้ยง การส่ง การยิงประตู", plan: "เมื่อมีบอล" },
  { key: "tm", rating: "teammate", title: "เมื่อเพื่อนร่วมทีมมีบอล", sub: "การวิ่งหาพื้นที่ การช่วยเล่น การสื่อสาร", plan: "เมื่อเพื่อนมีบอล" },
  { key: "opp", rating: "opponent", title: "เมื่อฝ่ายตรงข้ามมีบอล", sub: "การเพรสซิ่ง การป้องกัน การวิ่งกลับ", plan: "เมื่อฝ่ายตรงข้ามมีบอล" },
  { key: "psy", rating: "psychosocial", title: "จิตใจและสังคม", sub: "การคุมอารมณ์ ความเป็นทีม การรับแรงกดดัน", plan: "จิตใจและสังคม" },
  { key: "phys", rating: "physical", title: "ร่างกายและความฟิต", sub: "การวอร์มอัพ โภชนาการ การพักผ่อน การซ้อมเสริม", plan: "ร่างกายและความฟิต" },
] as const;
export const KSS_COLS = [
  { key: "keep", label: "KEEP", desc: "สิ่งที่ทำได้ดี ทำต่อไป" },
  { key: "start", label: "START", desc: "สิ่งที่จะเริ่มทำ" },
  { key: "stop", label: "STOP", desc: "สิ่งที่ต้องหยุด" },
] as const;

export const PILLARS = [
  { key: "technical", label: "เทคนิค" },
  { key: "tactical", label: "แทคติก" },
  { key: "physical", label: "ร่างกาย" },
  { key: "mental", label: "จิตใจ" },
] as const;

// คำถาม "รู้จักตัวเอง" (ข้อความตามแบบฟอร์มเดิม)
export const ABOUT_QUESTIONS = [
  { key: "about_yourself", q: "คุณเป็นคนแบบไหน", hint: "บุคลิก นิสัย งานอดิเรก สิ่งที่ชอบทำทั้งในและนอกสนาม", short: "ฉันเป็นคนแบบไหน" },
  { key: "bring_to_squad", q: "การได้สวมเสื้อทีมชาติไทยมีความหมายกับคุณอย่างไร", hint: "ความรู้สึกเมื่อได้เป็นตัวแทนประเทศไทย", short: "ความหมายของเสื้อทีมชาติ" },
  { key: "role_model", q: "นักฟุตบอลต้นแบบของคุณคือใคร เพราะอะไร", hint: "สิ่งที่ชื่นชมและอยากเรียนรู้จากเขา", short: "นักฟุตบอลต้นแบบ" },
  { key: "retire_words", q: "เมื่อเลิกเล่นแล้ว อยากให้คนจดจำคุณอย่างไร", hint: "สิ่งที่อยากฝากไว้ในวงการฟุตบอล", short: "อยากให้คนจดจำว่า" },
  { key: "personal_goal_outside", q: "เป้าหมายในชีวิตนอกสนามคืออะไร", hint: "เช่น การเรียน ครอบครัว อาชีพ", short: "เป้าหมายนอกสนาม" },
] as const;

const P = (key: string, label: string, type: IdpType, group: string, extra: Partial<IdpField> = {}): IdpField => ({ key, label, type, group, who: "player", ...extra });
const C = (key: string, label: string, type: IdpType, group: string, extra: Partial<IdpField> = {}): IdpField => ({ key, label, type, group, who: "coach", ...extra });

export const IDP_FIELDS: IdpField[] = [
  // ข้อมูลเสริมในทีม — เจ้าหน้าที่กรอก (ไม่บังคับ) · นักกีฬาไม่ต้องกรอกข้อมูลส่วนตัวซ้ำ (ชื่อ วันเกิด ส่วนสูง สโมสร ใช้จากโปรไฟล์)
  C("age_group", "รุ่น", "select", "ข้อมูลนักกีฬา", { options: AGE_GROUPS }),
  C("primary_role", "ตำแหน่งหลัก", "select", "ข้อมูลนักกีฬา", { options: IDP_ROLES }),
  C("secondary_roles", "ตำแหน่งรอง", "multi", "ข้อมูลนักกีฬา", { options: IDP_ROLES }),
  C("squad_number", "หมายเลขเสื้อ", "number", "ข้อมูลนักกีฬา"),
  C("international_caps", "จำนวนนัดทีมชาติ", "number", "ข้อมูลนักกีฬา"),
  C("last_club", "สโมสรก่อนหน้า", "text", "ข้อมูลนักกีฬา"),
  C("mentor", "โค้ช / ผู้ดูแล", "text", "ข้อมูลนักกีฬา"),
  C("education", "การศึกษา (ชั้น / โรงเรียน)", "text", "ข้อมูลนักกีฬา"),
  C("joined_year", "ปีที่เข้าทีมชาติ / แคมป์ครั้งแรก", "text", "ข้อมูลนักกีฬา"),
  C("parents_siblings", "พ่อแม่ / พี่น้อง", "text", "ข้อมูลนักกีฬา"),
  C("father_height", "ส่วนสูงพ่อ (ซม.)", "number", "ข้อมูลนักกีฬา"),
  C("mother_height", "ส่วนสูงแม่ (ซม.)", "number", "ข้อมูลนักกีฬา"),
  C("football_achievements", "ผลงานและรางวัล", "textarea", "ข้อมูลนักกีฬา"),
  C("injury_history", "ประวัติการบาดเจ็บ", "textarea", "ข้อมูลนักกีฬา"),
  // รู้จักตัวเอง · เป้าหมาย
  ...ABOUT_QUESTIONS.map((a) => P(a.key, a.short, "textarea", "รู้จักตัวเอง")),
  P("goal_short", "เป้าหมายระยะสั้น (3–6 เดือน)", "textarea", "เป้าหมาย"),
  P("goal_long", "เป้าหมายระยะยาว (1 ปีขึ้นไป)", "textarea", "เป้าหมาย"),
  // ประเมินตนเอง
  ...[1, 2, 3].map((n) => P(`strength${n}`, `จุดแข็ง ${n}`, "text", "ประเมินตนเอง")),
  ...[1, 2, 3].map((n) => P(`improve${n}`, `จุดที่ต้องพัฒนา ${n}`, "text", "ประเมินตนเอง")),
  ...PILLARS.map((p) => P(`dev_${p.key}`, `พัฒนาด้าน${p.label}`, "text", "ประเมินตนเอง")),
  ...KSS_AREAS.flatMap((a) => KSS_COLS.map((c) => P(`${a.key}_${c.key}`, `${a.title} · ${c.label}`, "textarea", "KEEP / START / STOP"))),
  // ความเห็นโค้ช
  C("strength_comments", "ความเห็นโค้ช · จุดแข็ง", "textarea", "ความเห็นโค้ช"),
  C("improve_comments", "ความเห็นโค้ช · จุดที่ต้องพัฒนา", "textarea", "ความเห็นโค้ช"),
  ...PILLARS.map((p) => C(`dev_${p.key}_comments`, `ความเห็นโค้ช · ด้าน${p.label}`, "textarea", "ความเห็นโค้ช")),
  ...KSS_AREAS.flatMap((a) => [
    C(`eval_${a.rating}_rating`, `ระดับ · ${a.title}`, "rating", "ความเห็นโค้ช", { options: RATINGS }),
    C(`eval_${a.rating}_comments`, `ความเห็นโค้ช · ${a.title}`, "textarea", "ความเห็นโค้ช"),
  ]),
  C("eval_overall_rating", "ระดับภาพรวม", "rating", "ความเห็นโค้ช", { options: RATINGS }),
  C("eval_xfactor", "จุดเด่นพิเศษ (X-Factor)", "text", "ความเห็นโค้ช"),
  C("eval_potential", "ประเมินศักยภาพ", "textarea", "ความเห็นโค้ช"),
  // ทดสอบร่างกาย
  C("phys_nordboard", "Nordboard", "text", "ทดสอบร่างกาย", { hint: "เช่น 3.2/4.1" }),
  C("phys_cmj", "CMJ (ซม.)", "number", "ทดสอบร่างกาย"),
  C("phys_broad_jump", "ยืนกระโดดไกล (ซม.)", "number", "ทดสอบร่างกาย"),
  C("phys_pushups", "วิดพื้นสูงสุด (ครั้ง)", "number", "ทดสอบร่างกาย"),
  C("phys_chinups", "ดึงข้อสูงสุด (ครั้ง)", "number", "ทดสอบร่างกาย"),
  C("phys_sprint_10m", "วิ่ง 10 ม. (วินาที)", "number", "ทดสอบร่างกาย"),
  C("phys_sprint_20m", "วิ่ง 20 ม. (วินาที)", "number", "ทดสอบร่างกาย"),
  C("phys_vo2max", "VO2max", "number", "ทดสอบร่างกาย"),
  C("phys_sc_comments", "ความเห็นโค้ชฟิตเนส", "textarea", "ทดสอบร่างกาย"),
  // สรุปการแข่งขัน
  C("match_played", "ลงเล่น (นัด)", "number", "สรุปการแข่งขัน"),
  C("match_starts", "ตัวจริง (นัด)", "number", "สรุปการแข่งขัน"),
  C("match_avg_minutes", "นาทีเฉลี่ยต่อนัด", "number", "สรุปการแข่งขัน"),
  C("match_availability_pct", "พร้อมลงเล่น (%)", "number", "สรุปการแข่งขัน"),
  C("match_goals", "ประตู", "number", "สรุปการแข่งขัน"),
  C("match_assists", "แอสซิสต์", "number", "สรุปการแข่งขัน"),
  C("match_yellow", "ใบเหลือง", "number", "สรุปการแข่งขัน"),
  C("match_red", "ใบแดง", "number", "สรุปการแข่งขัน"),
  // สถิติวิดีโอ (HUDL)
  C("hudl_forward_pass_pct", "ส่งไปข้างหน้า %", "text", "สถิติ HUDL"),
  C("hudl_give_and_go_pct", "ทำทีเดียว (Give & Go) %", "text", "สถิติ HUDL"),
  C("hudl_pass_per70", "ส่งบอลต่อ 70 นาที", "text", "สถิติ HUDL"),
  C("hudl_crosses_per70", "เปิดบอลต่อ 70 นาที", "text", "สถิติ HUDL"),
  C("hudl_rwtb_per70", "เลี้ยงบอลขึ้นหน้า (RWTB) ต่อ 70 นาที", "text", "สถิติ HUDL"),
  C("hudl_turnovers_pct", "เสียบอล %", "text", "สถิติ HUDL"),
  C("hudl_goals", "ประตู (HUDL)", "number", "สถิติ HUDL"),
  C("hudl_assists", "แอสซิสต์ (HUDL)", "number", "สถิติ HUDL"),
  C("hudl_shots_1_2_touch_pct", "ยิงจาก 1–2 จังหวะ %", "text", "สถิติ HUDL"),
  C("hudl_shots_3plus_pct", "ยิงจาก 3 จังหวะขึ้นไป %", "text", "สถิติ HUDL"),
  C("hudl_shots_per70", "ยิงต่อ 70 นาที", "text", "สถิติ HUDL"),
  C("hudl_bpo_per70", "BPO ต่อ 70 นาที", "text", "สถิติ HUDL"),
  C("hudl_1v1_won_pct", "ชนะ 1 ต่อ 1 %", "text", "สถิติ HUDL"),
  C("hudl_1v1_beaten_pct", "ถูกผ่าน 1 ต่อ 1 %", "text", "สถิติ HUDL"),
  C("hudl_engagement", "การมีส่วนร่วมในเกม", "rating", "สถิติ HUDL", { options: RATINGS }),
  C("video_hudl_url", "ลิงก์ HUDL", "url", "สถิติ HUDL"),
  C("video_youtube_url", "ลิงก์ YouTube", "url", "สถิติ HUDL"),
  // แผนพัฒนา 4 ข้อ
  ...[1, 2, 3, 4].flatMap((n) => [
    C(`idp${n}_area`, `แผนข้อ ${n} · สถานการณ์`, "select", "แผนพัฒนา", { options: KSS_AREAS.map((a) => a.plan) }),
    C(`idp${n}_focus`, `แผนข้อ ${n} · สิ่งที่มุ่งพัฒนา`, "text", "แผนพัฒนา"),
    C(`idp${n}_action`, `แผนข้อ ${n} · วิธีฝึก / สิ่งที่ต้องทำ`, "textarea", "แผนพัฒนา"),
    C(`idp${n}_kpi`, `แผนข้อ ${n} · วัดผลอย่างไร (KPI)`, "text", "แผนพัฒนา"),
  ]),
  { key: "coach_notes", label: "บันทึกส่วนตัวของโค้ช", who: "private", type: "textarea", group: "บันทึกส่วนตัว" },
];

export const FIELD_BY_KEY = new Map(IDP_FIELDS.map((f) => [f.key, f]));
export const PLAYER_KEYS = IDP_FIELDS.filter((f) => f.who === "player").map((f) => f.key);

export type IdpData = Record<string, string | string[]>;

const MAX_LEN = 3000;
// ทำความสะอาดค่าที่ส่งมา: เฉพาะช่องที่รู้จัก (และที่ผู้กรอกมีสิทธิ์) · ตัดช่องว่าง · ตัวเลขต้องเป็นตัวเลข · ตัวเลือกต้องอยู่ในรายการ
export function cleanIdp(input: Record<string, unknown>, allowed: (f: IdpField) => boolean): IdpData {
  const out: IdpData = {};
  for (const [key, raw] of Object.entries(input)) {
    const f = FIELD_BY_KEY.get(key);
    if (!f || !allowed(f)) continue;
    if (f.type === "multi") {
      const list = (Array.isArray(raw) ? raw : String(raw ?? "").split("|")).map((x) => String(x).trim()).filter((x) => f.options?.includes(x));
      out[key] = [...new Set(list)];
      continue;
    }
    const v = String(raw ?? "")
      .replace(/\r\n?/g, "\n")
      .trim()
      .slice(0, MAX_LEN);
    if (!v) {
      out[key] = "";
      continue;
    }
    if (f.type === "number") {
      const n = Number(v.replace(/,/g, ""));
      if (!Number.isFinite(n)) throw new Error(`"${f.label}" ต้องเป็นตัวเลข`);
      out[key] = String(n);
    } else if ((f.type === "select" || f.type === "rating") && f.options && !f.options.includes(v)) {
      throw new Error(`"${f.label}" ไม่มีตัวเลือกนี้`);
    } else if (f.type === "url" && !/^https?:\/\//i.test(v)) {
      throw new Error(`"${f.label}" ต้องขึ้นต้นด้วย https://`);
    } else out[key] = v;
  }
  return out;
}

// อ่านค่าเป็นข้อความ (multi → คั่นด้วย ", ")
export const idpText = (d: IdpData | null | undefined, key: string) => {
  const v = d?.[key];
  return Array.isArray(v) ? v.join(", ") : (v ?? "");
};

// ส่วนสูงเมื่อโตเต็มที่โดยประมาณ (ค่าเฉลี่ยพ่อแม่ ± 6.5 ซม. ตามเพศ)
export function projectedHeight(d: IdpData | null | undefined, gender: string) {
  const f = Number(idpText(d, "father_height"));
  const m = Number(idpText(d, "mother_height"));
  if (!(f > 0 && m > 0)) return null;
  return Math.round(((f + m) / 2 + (gender === "F" ? -6.5 : 6.5)) * 10) / 10;
}

// ความคืบหน้าของนักกีฬา: นับช่องหลักของ IDP ที่ตอบแล้ว
const CORE_KEYS = [...ABOUT_QUESTIONS.map((a) => a.key), "goal_short", "goal_long", "strength1", "improve1", ...PILLARS.map((p) => `dev_${p.key}`), ...KSS_AREAS.map((a) => `${a.key}_keep`)];
export function playerProgress(d: IdpData | null | undefined) {
  const done = CORE_KEYS.filter((k) => idpText(d, k).trim()).length;
  return { done, total: CORE_KEYS.length };
}
