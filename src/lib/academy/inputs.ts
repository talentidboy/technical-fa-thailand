// รูปแบบการกรอกของแต่ละข้อในใบสมัคร Academy Licensing
// auto = ระบบตรวจจากข้อมูลบุคลากร/ทีมให้ (ไม่ต้องกรอก) · file = แนบไฟล์ (บังคับอย่างน้อย 1 ไฟล์) · form = กรอกตามช่องของข้อนั้น
// คำตอบแบบกรอกเก็บเป็น JSON ในช่อง note ของ academy_evidence ({"v":1,"a":{...}}) — ไม่ต้องเพิ่มคอลัมน์ในฐานข้อมูล
// ข้อความเดิมที่ไม่ใช่ JSON (ใบสมัครก่อนเปลี่ยนรูปแบบ) ยังแสดงให้เห็น แต่ต้องกรอกตามช่องใหม่จึงนับว่าครบ
import type { AcademyLevel } from "./";
import { mapHref } from "./map-link";

// ความกว้างของช่องบนจอใหญ่ (เต็มแถว = 12) · ไม่ระบุ = ครึ่งแถว
type Span = 3 | 4 | 5;

// แสดงและบังคับเฉพาะเมื่อช่อง key เลือกคำตอบ is
export type When = { key: string; is: string };

export type Field =
  | { key: string; type: "text" | "textarea" | "email" | "tel" | "date"; label: string; placeholder?: string; optional?: boolean; span?: Span; when?: When }
  | { key: string; type: "number"; label: string; unit?: string; min?: number; max?: number; optional?: boolean; decimal?: boolean }
  | { key: string; type: "select"; label: string; options: string[]; optional?: boolean; span?: Span }
  | { key: string; type: "checks"; label: string; options: string[]; optional?: boolean }
  | { key: string; type: "yesno"; label: string; options?: string[]; optional?: boolean } // options = ตัวเลือกอื่นแทน ใช่/ไม่ใช่ (เลือกได้ข้อเดียว)
  // ตารางโปรแกรมการแข่งขัน (ตามคำแนะนำการกรอกโปรแกรมแมตช์): 1 แถว = 1 ทีม 1 รายการ
  | { key: string; type: "games"; label: string; optional?: boolean }
  | { key: string; type: "province"; label: string; optional?: boolean }
  // ตำแหน่งบน Google Maps: ลิงก์แชร์ หรือพิกัด "ละติจูด, ลองจิจูด"
  | { key: string; type: "map"; label: string; optional?: boolean }
  // รายการเพิ่มได้หลายแถว (สนาม / เจ้าหน้าที่ / รุ่นอายุ ...) — item = คำนำหน้าแถว เช่น "สนามที่" · add = ข้อความบนปุ่มเพิ่ม
  | { key: string; type: "rows"; label: string; item: string; add: string; cols: Col[]; optional?: boolean };

// ช่องในแต่ละแถว · file = อัปโหลดทันทีที่เลือก แล้วเก็บรหัสเอกสารไว้ในแถว · tid = รหัส Talent ID (ตรวจกับฐานข้อมูลตอนบันทึก)
export type Col = {
  key: string;
  label: string;
  kind: "text" | "number" | "select" | "days" | "file" | "tid" | "date";
  options?: string[];
  optional?: boolean;
  placeholder?: string;
  unit?: string;
  min?: number;
  max?: number;
  hint?: string;
};
export type RowFile = { id: number; name: string };
export type Row = Record<string, string | string[] | RowFile>;

// ไฟล์แนบของข้อแบบกรอกข้อมูล · replaces = ช่องที่ใช้ไฟล์แทนการกรอกได้ (กรอก หรือ แนบไฟล์ อย่างใดอย่างหนึ่ง)
export type FormFiles = { hint: string; replaces?: string[]; when?: When };

export type InputSpec = { mode: "auto" } | { mode: "file"; hint: string; noNote?: boolean } | { mode: "form"; fields: Field[]; files?: FormFiles };

export type GameRow = { team: string; gender: string; event: string; matches: number };
export type Answer = string | string[] | GameRow[] | Row[];
export type Answers = Record<string, Answer>;

export const GAME_TEAMS = ["U8", "U10", "U12", "U13", "U14", "U15", "U16", "U17", "U18", "U19", "U21"];
export const YES_NO = ["ใช่", "ไม่ใช่"];
export const DAYS = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
export const GAME_GENDERS = ["ชาย", "หญิง", "ผสม"];

const FREQ = ["ทุกสัปดาห์", "ทุก 2 สัปดาห์", "ทุกเดือน", "ทุก 3 เดือน", "ปีละ 2 ครั้ง", "ปีละครั้ง"];
const FUNDING = ["ค่าสมัคร / ค่าเรียน", "ผู้สนับสนุน (สปอนเซอร์)", "สโมสรต้นสังกัด", "หน่วยงานรัฐ / ท้องถิ่น", "สถานศึกษา", "ทุนส่วนตัวของเจ้าของ", "อื่น ๆ"];
type Extra = { placeholder?: string; optional?: boolean; span?: Span; when?: When };
const t = (key: string, label: string, extra: Extra = {}): Field => ({ key, type: "text", label, ...extra });
const area = (key: string, label: string, extra: Extra = {}): Field => ({ key, type: "textarea", label, ...extra });
const num = (key: string, label: string, unit?: string, min = 0, max?: number): Field => ({ key, type: "number", label, unit, min, max });
const sel = (key: string, label: string, options: string[], span?: Span): Field => ({ key, type: "select", label, options, span });
const checks = (key: string, label: string, options: string[]): Field => ({ key, type: "checks", label, options });
const file = (hint: string): InputSpec => ({ mode: "file", hint });
const form = (...fields: Field[]): InputSpec => ({ mode: "form", fields });
const formFiles = (files: FormFiles, ...fields: Field[]): InputSpec => ({ mode: "form", fields, files });

// ช่วงอายุการพัฒนา 3 ช่วง (ข้อ 2.1.1)
const STAGES = ["ระดับขั้นพื้นฐาน (Grassroots) ผู้เล่นอายุ 6–12 ปี", "ระดับเยาวชน (Youth) ผู้เล่นอายุ 13–18 ปี", "ระดับเยาวชนขั้นสูง (Elite Youth) ผู้เล่นอายุ 18–21 ปี"];
const RELEASE_FILES: FormFiles = { hint: "ไฟล์นโยบายและขั้นตอนการปล่อยตัวผู้เล่น", replaces: ["policy"] };
const RELEASE = [
  area("policy", "นโยบายและขั้นตอนการปล่อยตัวผู้เล่น"),
  t("approver", "ผู้มีอำนาจอนุมัติ", { placeholder: "ชื่อ-นามสกุล" }),
  t("approverRole", "ตำแหน่งของผู้มีอำนาจอนุมัติ", { placeholder: "เช่น หัวหน้าอคาเดมี" }),
];
const PSY_FILES: FormFiles = { hint: "เอกสารการให้คำแนะนำด้านจิตวิทยา", replaces: ["who", "approach"] };
const PSY = [t("who", "ผู้ให้คำแนะนำด้านจิตวิทยา", { placeholder: "เช่น ผู้ฝึกสอน นักจิตวิทยาการกีฬา" }), area("approach", "แนวทางการให้คำแนะนำ")];

type Spec = InputSpec | { byLevel: Partial<Record<AcademyLevel, InputSpec>>; other: InputSpec };

const SPECS: Record<string, Spec> = {
  // ===== หมวด 1 การจัดการและองค์กร =====
  "1.1.1": form(
    num("founded", "ปีที่ก่อตั้ง", "พ.ศ.", 2400, 2700),
    sel("legal", "สถานะของอคาเดมี", ["นิติบุคคล (บริษัท / สมาคม / มูลนิธิ)", "อคาเดมีของสโมสร", "อคาเดมีของโรงเรียน / สถานศึกษา", "ยังไม่เป็นนิติบุคคล"]),
    t("venue", "สถานที่ฝึกซ้อมหลัก", { placeholder: "เช่น สนามกีฬากลางจังหวัด" }),
    { key: "province", type: "province", label: "จังหวัด" },
    area("address", "ที่อยู่", { placeholder: "เลขที่ ถนน ตำบล/แขวง อำเภอ/เขต รหัสไปรษณีย์" }),
    { key: "map", type: "map", label: "ตำแหน่งบน Google Maps", optional: true },
    area("summary", "ข้อมูลโดยย่อของอคาเดมี", { placeholder: "ลักษณะเด่น จำนวนผู้เล่น กลุ่มอายุที่รับ" }),
  ),
  "1.1.2": form(
    sel("title", "คำนำหน้า", ["นาย", "นาง", "นางสาว"], 3),
    t("firstName", "ชื่อผู้เป็นเจ้าของอคาเดมี", { span: 5 }),
    t("lastName", "นามสกุล", { span: 4 }),
    area("purpose", "จุดประสงค์ในการทำอคาเดมี"),
  ),
  "1.1.3": { byLevel: { BRONZE: { mode: "auto" } }, other: file("สัญญาจ้างหัวหน้าอคาเดมี (ระบบตรวจใบอนุญาตผู้ฝึกสอนจากรายชื่อบุคลากรให้แล้ว)") },
  "1.1.4": {
    byLevel: { GOLD: formFiles({ hint: "เอกสารปรัชญาและแนวทางในการพัฒนานักฟุตบอล", replaces: ["philosophy", "approach"] }, area("philosophy", "ปรัชญาในการทำอคาเดมี"), area("approach", "แนวทางในการพัฒนานักฟุตบอล")) },
    other: formFiles({ hint: "เอกสารแนวทางในการพัฒนานักฟุตบอล", replaces: ["approach"] }, area("approach", "แนวทางในการพัฒนานักฟุตบอล")),
  },
  "1.2.1": form(
    {
      key: "people",
      type: "rows",
      label: "เจ้าหน้าที่สนับสนุน",
      item: "คนที่",
      add: "เพิ่มเจ้าหน้าที่",
      cols: [
        { key: "name", label: "ชื่อ-นามสกุล", kind: "text" },
        { key: "duty", label: "หน้าที่", kind: "select", options: ["ธุรการ / เลขานุการ", "การเงิน / บัญชี", "ประชาสัมพันธ์ / สื่อ", "ดูแลสนามและอุปกรณ์", "การแพทย์ / กายภาพ", "ประสานงานผู้ปกครอง", "อื่น ๆ"] },
        { key: "idCard", label: "รูปบัตรประชาชน", kind: "file", hint: "เห็นเฉพาะอคาเดมีและสมาคมฯ · ควรขีดทับ “ใช้สำหรับ Academy Licensing เท่านั้น”" },
      ],
    },
  ),
  "1.2.2": form(t("name", "ชื่อ-นามสกุล เลขานุการ"), { key: "phone", type: "tel", label: "เบอร์โทรศัพท์" }, { key: "email", type: "email", label: "อีเมล", optional: true }),
  "1.2.3": { mode: "file", hint: "ผังองค์กรคณะผู้บริหาร (PDF หรือรูปภาพ)", noNote: true },
  "1.3.1": { mode: "auto" },
  "1.3.2": form(sel("freq", "ความถี่ในการประชุม", FREQ), { key: "last", type: "date", label: "ประชุมครั้งล่าสุด" }, area("topics", "หัวข้อการประชุมโดยสรุป")),
  "1.3.3": file("นโยบายหรือหลักฐานการพัฒนาศักยภาพเจ้าหน้าที่/ผู้ฝึกสอน (เช่น กำหนดการ ใบรับรองหลักสูตร)"),
  "1.3.4": file("ข้อตกลงความร่วมมือ (MOU) ในการรับผู้ฝึกสอนเข้าศึกษา/ดูงาน"),
  "1.4.1": file("เอกสารงบประมาณประจำปี"),
  "1.4.2": {
    byLevel: { GOLD: form(num("budget", "งบประมาณดำเนินการต่อปี", "บาท"), area("enough", "ความเพียงพอของงบประมาณ (รายจ่ายหลัก / แผนสำรอง)")) },
    other: form(checks("sources", "แหล่งที่มาของงบประมาณ", FUNDING), area("sponsors", "ผู้สนับสนุนหลัก", { optional: true })),
  },
  "1.4.3": form(checks("sources", "แหล่งที่มาของงบประมาณ", FUNDING), area("sponsors", "ผู้สนับสนุนหลัก", { optional: true })),
  "1.5.1": form(
    {
      key: "pitches",
      type: "rows",
      label: "สนามที่ใช้ฝึกซ้อม/แข่งขัน",
      item: "สนามที่",
      add: "เพิ่มสนาม",
      cols: [
        { key: "name", label: "ชื่อสนาม / สถานที่", kind: "text" },
        { key: "size", label: "ขนาดสนาม", kind: "select", options: ["มาตรฐาน 11 คน (100–110 × 64–75 ม.)", "ฟุตบอล 7–8 คน", "ฟุตซอล / สนามเล็ก"] },
        { key: "surface", label: "พื้นสนาม", kind: "select", options: ["หญ้าจริง", "หญ้าเทียม", "อื่น ๆ"] },
        { key: "own", label: "การใช้สนาม", kind: "select", options: ["เป็นเจ้าของ", "เช่า / ใช้ร่วมกับหน่วยงานอื่น"] },
      ],
    },
  ),
  "1.5.2": formFiles(
    { hint: "รูปถ่ายอุปกรณ์ที่ใช้ฝึกซ้อม/แข่งขัน" },
    checks("items", "อุปกรณ์ที่มีเพียงพอ", ["ลูกฟุตบอลตามรุ่นอายุ", "ประตูมาตรฐาน ยึดแน่นหนา", "กรวย / มาร์คเกอร์", "เสื้อเอี๊ยม", "อุปกรณ์ปฐมพยาบาล", "อุปกรณ์ผู้รักษาประตู"]),
    area("safety", "การตรวจและดูแลความปลอดภัยของอุปกรณ์"),
  ),
  "1.5.3": formFiles({ hint: "รูปถ่ายห้องพักผู้เล่น" }, num("rooms", "จำนวนห้องพักผู้เล่น", "ห้อง", 1), num("beds", "รองรับผู้เล่นได้", "คน", 1)),
  "1.5.4": formFiles({ hint: "รูปถ่ายห้องฟิตเนสและห้องทำงาน" }, { key: "gym", type: "yesno", label: "มีห้องฟิตเนส" }, num("offices", "จำนวนห้องทำงานเจ้าหน้าที่", "ห้อง", 1)),
  "1.6.1": { mode: "auto" },
  "1.6.2": { mode: "auto" },

  // ===== หมวด 2 โปรแกรมการฝึกสอน =====
  "2.1.1": form(checks("ages", "ช่วงอายุที่พัฒนา", STAGES), area("note", "การแบ่งกลุ่มตามช่วงอายุ", { optional: true })),
  "2.1.2": file("แผนการพัฒนานักฟุตบอลระดับเยาวชน"),
  "2.2.1": formFiles({ hint: "ไฟล์นโยบายในการคัดเลือกนักฟุตบอล", replaces: ["policy"] }, area("policy", "นโยบายในการคัดเลือกนักฟุตบอล")),
  "2.2.2": form(t("period", "ช่วงเวลาที่เปิดคัดเลือกในแต่ละปี", { placeholder: "เช่น เมษายน และ ตุลาคม" }), area("steps", "ขั้นตอนการคัดเลือก")),
  "2.2.3": file("รายงานข้อมูล/ผลการคัดเลือกนักฟุตบอล"),
  "2.3.1": file("หลักสูตรการฝึกสอน (เนื้อหาและเป้าหมาย)"),
  "2.3.2": file("ตัวอย่างแผนการฝึกซ้อม"),
  "2.3.3": form(num("minutes", "ระยะเวลาฝึกต่อครั้ง", "นาที", 30, 300), area("style", "รูปแบบการฝึกซ้อม")),
  "2.4.1": form({ key: "games", type: "games", label: "โปรแกรมการแข่งขันของแต่ละทีม" }),
  "2.4.2": form(area("fit", "ความเหมาะสมของโปรแกรมการแข่งขันต่อช่วงอายุ")),
  "2.4.3": form(
    { key: "everyone", type: "yesno", label: "ผู้เล่นทุกคนในอคาเดมีได้ลงเล่นในเกม" },
    num("share", "เวลาลงเล่นขั้นต่ำของผู้เล่นแต่ละคน", "% ของเกม", 0, 100),
    area("guide", "แนวทางการกำหนดจำนวนเกมการแข่งขันของนักฟุตบอล"),
  ),
  "2.5.1": formFiles(
    { hint: "รูปถ่ายหรือไฟล์ตัวอย่างการให้ข้อเสนอแนะแก่นักฟุตบอล" },
    checks("ways", "วิธีให้ข้อเสนอแนะแก่นักฟุตบอล", ["พูดคุยรายบุคคล", "ประชุมทีม", "วิดีโอวิเคราะห์", "เอกสาร / รายงานพัฒนาการ", "กลุ่ม LINE / แอปพลิเคชัน"]),
    sel("freq", "ความถี่", ["หลังการฝึกทุกครั้ง", ...FREQ.slice(0, 4)]),
  ),
  "2.5.2": file("เอกสารการประเมินนักฟุตบอล"),
  "2.6.1": form(
    {
      key: "teams",
      type: "rows",
      label: "โปรแกรมฝึกซ้อมของแต่ละรุ่นอายุ",
      item: "รุ่นที่",
      add: "เพิ่มรุ่นอายุ",
      cols: [
        { key: "team", label: "รุ่นอายุ / ทีม", kind: "text", placeholder: "เช่น U12" },
        { key: "minutes", label: "ระยะเวลาต่อครั้ง", kind: "number", unit: "นาที", min: 30, max: 300 },
        { key: "days", label: "วันที่ฝึกซ้อม (อย่างน้อย 2 วันต่อสัปดาห์)", kind: "days", min: 2 },
      ],
    },
  ),
  "2.6.2": formFiles(
    { hint: "ตัวอย่างการบันทึกข้อมูล" },
    checks("tests", "แบบทดสอบที่เลือกใช้เพื่อประเมินความหนักในการฝึกซ้อมหรือออกกำลังกาย", ["1RM (One-Repetition Maximum)", "RPE (Rate of Perceived Exertion)", "TQR (Total Quality Recovery)"]),
  ),
  "2.6.3": formFiles({ hint: "ตัวอย่างผลการทดสอบ" }, sel("freq", "ความถี่ในการทดสอบสมรรถภาพ", FREQ.slice(3)), {
    key: "testList",
    type: "rows",
    label: "รายการทดสอบ และรุ่นอายุที่เริ่มใช้",
    item: "รายการที่",
    add: "เพิ่มรายการทดสอบ",
    cols: [
      { key: "name", label: "รายการทดสอบ", kind: "text", placeholder: "เช่น วิ่ง 30 เมตร, Yo-Yo test, กระโดดไกล" },
      { key: "age", label: "รุ่นอายุที่เริ่มใช้", kind: "select", options: GAME_TEAMS },
    ],
  }),
  // Silver / Gold: ตอบเรื่องการประเมินผู้เล่นก่อน (รูปแบบเดียวกับการประเมินทีมงาน) แล้วจึงเป็นนโยบายการปล่อยตัว
  "2.7.1": {
    byLevel: { BRONZE: formFiles(RELEASE_FILES, ...RELEASE) },
    other: formFiles(RELEASE_FILES, sel("playerFreq", "ความถี่ในการประเมินผู้เล่น", FREQ.slice(2)), area("playerMethod", "วิธีการประเมินผู้เล่น"), ...RELEASE),
  },
  "2.7.2": formFiles({ hint: "ตัวอย่างการประเมินทีมงาน" }, sel("freq", "ความถี่ในการประเมินทีมงาน", FREQ.slice(2)), area("method", "วิธีการประเมิน")),
  "2.8.1": form(num("players", "นักฟุตบอลที่ได้รับการคัดเลือก (ทีมชาติ / ภูมิภาค / สโมสรอาชีพ)", "คน"), area("results", "ผลงานและนักฟุตบอลที่ประสบความสำเร็จ"), {
    key: "talents",
    type: "rows",
    label: "รายชื่อนักฟุตบอล และ Talent ID",
    item: "คนที่",
    add: "เพิ่ม Talent ID",
    optional: true,
    cols: [
      { key: "name", label: "ชื่อ-นามสกุล", kind: "text" },
      { key: "tid", label: "รหัส Talent ID", kind: "tid", placeholder: "TID-00001", optional: true, hint: "ชื่อต้องตรงกับในระบบ Talent ID · ยังไม่มีรหัสเว้นว่างได้" },
      { key: "level", label: "ได้รับการคัดเลือกไปที่", kind: "select", options: ["ทีมชาติ", "ทีมภูมิภาค / จังหวัด", "สโมสรอาชีพ", "อื่น ๆ"] },
    ],
  }),
  "2.8.2": file("รายงานผลการดำเนินงานประจำปี"),
  "2.8.3": form(num("players", "นักฟุตบอลที่ได้ร่วมฝึก/แข่งกับทีมชุดใหญ่", "คน"), area("detail", "รายละเอียด")),

  // ===== หมวด 3 สุขภาพและสวัสดิการ =====
  "3.1.1": form({
    key: "coaches",
    type: "rows",
    label: "ผู้ฝึกสอนที่ผ่านการอบรมปฐมพยาบาลเบื้องต้น",
    item: "คนที่",
    add: "เพิ่มผู้ฝึกสอน",
    cols: [
      { key: "name", label: "ชื่อ-นามสกุล", kind: "text" },
      { key: "certificate", label: "ใบรับรองการอบรม", kind: "file" },
    ],
  }),
  "3.1.2": form(sel("freq", "ความถี่ในการตรวจสุขภาพผู้เล่น", ["ปีละครั้ง", "ปีละ 2 ครั้ง", "ก่อนเริ่มฤดูกาล"]), t("clinic", "สถานพยาบาลที่ตรวจ")),
  "3.1.3": form(
    checks("support", "การสนับสนุนทางการแพทย์ที่มี", ["ชุดปฐมพยาบาลประจำสนาม", "ผู้ดูแลปฐมพยาบาลขณะฝึก/แข่ง", "ข้อตกลงกับโรงพยาบาลใกล้เคียง", "ประกันอุบัติเหตุผู้เล่น", "เครื่อง AED"]),
    t("hospital", "โรงพยาบาล/สถานพยาบาลที่ประสานงาน"),
    { key: "distance", type: "number", label: "ระยะทางจากอคาเดมีไปโรงพยาบาล", unit: "กม.", min: 0, max: 500, decimal: true },
  ),
  "3.1.4": formFiles(
    { hint: "โปรแกรมป้องกันการบาดเจ็บของอคาเดมี", when: { key: "program", is: "มี ของอคาเดมี" } },
    { key: "program", type: "yesno", label: "โปรแกรมป้องกันการบาดเจ็บ", options: ["ไม่มี", "มี FIFA 11+", "มี ของอคาเดมี"] },
  ),
  "3.2.1": {
    byLevel: { BRONZE: formFiles(PSY_FILES, ...PSY) },
    other: formFiles(
      PSY_FILES,
      checks("topics", "หัวข้อที่ครอบคลุมในการฝึกฝนด้านจิตใจ", ["การตั้งเป้าหมาย", "สมาธิ", "ความมั่นใจ", "ความมั่นคงทางอารมณ์", "สุขภาพจิต", "การประเมินตนเอง", "จินตภาพ", "ทัศนคติเชิงบวก", "ความเป็นผู้นำ"]),
      area("topicsOther", "ทักษะด้านจิตวิทยาอื่น ๆ หรือเพิ่มเติม", { optional: true }),
      { key: "psychologist", type: "yesno", label: "อคาเดมีมีนักจิตวิทยาด้านกีฬาหรือไม่", options: ["ไม่มี", "มี"] },
      t("psychologistName", "ชื่อนักจิตวิทยาด้านกีฬา", { placeholder: "ชื่อ-นามสกุล", when: { key: "psychologist", is: "มี" } }),
      ...PSY,
    ),
  },
  "3.3.1": file("นโยบายการคุ้มครองเยาวชน"),
  "3.3.2": form(area("guide", "การแนะนำหลักการใช้ชีวิตประจำวันแก่นักฟุตบอล")),
  "3.4.1": form(t("school", "สถานศึกษาที่ร่วมมือ"), area("detail", "รูปแบบความร่วมมือ")),
  "3.4.2": file("รายงานผลการศึกษาของนักฟุตบอล"),
  "3.5.1": form(
    checks("channels", "ช่องทางติดต่อผู้ปกครอง", ["กลุ่ม LINE", "Facebook / เพจ", "โทรศัพท์", "ประชุมผู้ปกครอง", "อีเมล", "เว็บไซต์"]),
    sel("freq", "ความถี่ในการสื่อสาร", FREQ.slice(0, 4)),
  ),
  "3.5.2": form(area("partners", "หน่วยงานที่ร่วมมือ (สโมสรท้องถิ่น สมาคมภูมิภาค ทีมชาติเยาวชน สถานศึกษา) และรูปแบบความร่วมมือ")),
  "3.5.3": form({
    key: "activities",
    type: "rows",
    label: "กิจกรรมของสมาคมฯ ที่เข้าร่วม/จัด",
    item: "กิจกรรมที่",
    add: "เพิ่มกิจกรรม",
    cols: [
      { key: "name", label: "ชื่อกิจกรรม", kind: "text", placeholder: "เช่น Grassroots Day" },
      { key: "date", label: "วันที่", kind: "date" },
    ],
  }),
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

// ข้อความหัวข้อในใบสมัครที่ต่างจากตารางเกณฑ์ (ระดับใบอนุญาตที่ต้องการบอกไว้ในผลตรวจของระบบแล้ว)
export function criterionTitle(c: { code: string; th: string; en: string }, level: AcademyLevel) {
  return c.code === "1.1.3" && level === "BRONZE" ? { th: "หัวหน้าอคาเดมี", en: "Head of the Academy" } : { th: c.th, en: c.en };
}

// คำอธิบายใต้หัวข้อ — บอกว่าข้อนี้หมายถึงอะไร
export const CRITERION_ABOUT: Record<string, string> = {
  "1.3.3": "เส้นทางในอาชีพสำหรับเจ้าหน้าที่ในอคาเดมี การวางนโยบายเป็นมาตรฐานในการเพิ่มประสิทธิภาพการทำงานทั้งเจ้าหน้าที่เทคนิคและเจ้าหน้าที่ทั่วไป เช่น การส่งเจ้าหน้าที่เข้าสู่หลักสูตรการสอนฟุตบอล การจัดการ และการตลาด เป็นต้น",
  "1.3.4": "อคาเดมีมีข้อตกลงกับสโมสร สถานศึกษา หรือหน่วยงานอื่น ในการรับผู้ฝึกสอนเข้าศึกษาดูงานหรือฝึกงาน เพื่อแลกเปลี่ยนความรู้และพัฒนาการฝึกสอน",
  "2.4.3": "อคาเดมีมีแนวทางให้ผู้เล่นทุกคนได้ลงเล่นในเกม และกำหนดสัดส่วนเวลาลงเล่นของผู้เล่นแต่ละคน",
  "2.8.2": "รายงานที่เกี่ยวข้องกับผู้เล่น ทีม ทีมงาน กิจกรรม และผลงานของผู้เล่นที่ได้รับโอกาสให้เล่นในระดับที่สูงขึ้น",
  "3.1.4": "อคาเดมีมีแนวปฏิบัติในการรักษาและป้องกันการบาดเจ็บของผู้เล่น",
  "3.6.2": "อคาเดมีมีการแจ้งเรื่องจรรยาบรรณในการทำงานของอคาเดมีและผู้ที่เกี่ยวข้อง พร้อมทั้งระเบียบปฏิบัติต่าง ๆ ภายในอคาเดมี เช่น ระเบียบการฝึกซ้อม การแข่งขัน และการเดินทาง",
};

export const MODE_LABEL: Record<InputSpec["mode"], string> = { auto: "ระบบตรวจให้", file: "แนบไฟล์", form: "กรอกข้อมูล" };

// ตัวเลือกที่เปลี่ยนชื่อแล้ว → คำตอบที่บันทึกไว้ก่อนหน้ายังนับและแสดงได้
function renamed(a: Answers): Answers {
  const out = { ...a };
  if (Array.isArray(a.ages)) {
    const ages = (a.ages as string[]).map((x) => {
      const n = Number(/^U(\d+)$/.exec(String(x))?.[1]);
      return n ? STAGES[n <= 12 ? 0 : n <= 18 ? 1 : 2] : x;
    });
    out.ages = [...new Set(ages)];
  }
  if (Array.isArray(a.support)) out.support = (a.support as string[]).map((x) => (x === "ประกันอุบัติเหตุนักกีฬา" ? "ประกันอุบัติเหตุผู้เล่น" : x));
  return out;
}

// อ่านคำตอบ: JSON รุ่นใหม่ → object · ข้อความเดิม → null (ใช้ legacyText)
export function parseAnswers(note: string | null): Answers | null {
  if (!note || note[0] !== "{") return null;
  try {
    const v = JSON.parse(note) as { v?: number; a?: Answers };
    return v && v.v === 1 && v.a && typeof v.a === "object" ? renamed(v.a) : null;
  } catch {
    return null;
  }
}
export const legacyText = (note: string | null) => (note && !parseAnswers(note) ? note : null);
export const encodeAnswers = (a: Answers) => JSON.stringify({ v: 1, a });

export const isRowFile = (v: unknown): v is RowFile => !!v && typeof v === "object" && !Array.isArray(v) && Number.isInteger((v as RowFile).id);
const rowsOf = (v: Answer | undefined) => (Array.isArray(v) ? (v as Row[]) : []);

// รหัสเอกสารที่แนบอยู่ในแถว (ไม่นับเป็นไฟล์แนบรวมของข้อ)
export function rowFileIds(spec: InputSpec, note: string | null): number[] {
  const a = parseAnswers(note);
  if (spec.mode !== "form" || !a) return [];
  return spec.fields.flatMap((f) => (f.type === "rows" ? rowsOf(a[f.key]).flatMap((r) => Object.values(r).filter(isRowFile).map((x) => x.id)) : []));
}

// ข้อนี้มีการแนบไฟล์ด้วยหรือไม่ (แสดงป้าย "แนบไฟล์" คู่กับ "กรอกข้อมูล")
export const wantsFiles = (spec: InputSpec) => spec.mode === "form" && (!!spec.files || spec.fields.some((f) => f.type === "rows" && f.cols.some((c) => c.kind === "file")));

// ช่องในแถวที่ยังไม่ครบ · docsOn = false → ไม่บังคับช่องไฟล์
function missingCells(f: Extract<Field, { type: "rows" }>, rows: Row[], docsOn: boolean): string[] {
  return rows.flatMap((r, i) => {
    const lack = f.cols.filter((c) => {
      const v = r[c.key];
      if (c.kind === "file") return !c.optional && docsOn && !isRowFile(v);
      if (c.kind === "days") return !c.optional && (Array.isArray(v) ? v.length : 0) < (c.min ?? 1);
      return !c.optional && !v;
    });
    return lack.length ? [`${f.item} ${i + 1}: ${lack.map((c) => c.label).join(", ")}`] : [];
  });
}

const hasValue = (v: Answer | undefined) => (Array.isArray(v) ? v.length > 0 : !!v && String(v).trim() !== "");

// ช่อง/ไฟล์แบบมีเงื่อนไข ใช้อยู่หรือไม่ตามคำตอบที่เลือก
const applies = (x: { when?: When }, answers: Answers | null) => !x.when || answers?.[x.when.key] === x.when.is;
const whenOf = (f: Field) => ("when" in f ? { when: f.when } : {});

// ช่องที่ยังไม่ได้กรอก (ช่องบังคับ)
export function missingFields(spec: InputSpec, answers: Answers | null): Field[] {
  if (spec.mode !== "form") return [];
  return spec.fields.filter((f) => !f.optional && applies(whenOf(f), answers) && !hasValue(answers?.[f.key]));
}

// สถานะความครบของข้อ — ใช้ร่วมกันทั้งการแสดงผลและการตรวจก่อนส่ง (ส่งได้เมื่อทุกข้อครบเท่านั้น)
// auto = ผลตรวจจากข้อมูลบุคลากร/ทีม (ต้องผ่าน) · docsOn = ระบบแนบไฟล์เปิดใช้งาน (ถ้าปิด ข้อแบบแนบไฟล์ใช้คำอธิบายแทนได้)
export type ItemState = { filled: boolean; started: boolean; missing: string[] };
export function itemState(spec: InputSpec, e: { note: string | null; docCount: number }, auto: { ok: boolean } | undefined, docsOn: boolean): ItemState {
  const missing: string[] = [];
  if (auto && !auto.ok) missing.push("ข้อมูลบุคลากร/ทีมยังไม่ครบตามเกณฑ์");
  if (spec.mode === "file" && !(e.docCount > 0 || (!docsOn && !!e.note?.trim()))) missing.push(docsOn ? "ไฟล์แนบ" : "คำอธิบาย");
  if (spec.mode === "form") {
    const answers = parseAnswers(e.note);
    const hasFile = e.docCount - rowFileIds(spec, e.note).length > 0;
    const swap = docsOn ? (spec.files?.replaces ?? []) : [];
    const lack = missingFields(spec, answers).filter((f) => !(hasFile && swap.includes(f.key)));
    missing.push(...lack.map((f) => (swap.includes(f.key) ? `${f.label} (หรือแนบไฟล์)` : f.label)));
    if (spec.files && !spec.files.replaces && applies(spec.files, answers) && docsOn && !hasFile) missing.push("ไฟล์แนบ");
    for (const f of spec.fields) if (f.type === "rows") missing.push(...missingCells(f, rowsOf(answers?.[f.key]), docsOn));
  }
  const started = spec.mode === "auto" ? !!auto : e.docCount > 0 || !!e.note;
  return { filled: missing.length === 0, started, missing };
}

function cleanRow(cols: Col[], r: Row, where: string): Row {
  const row: Row = {};
  for (const c of cols) {
    const v = r[c.key];
    if (c.kind === "file") {
      if (isRowFile(v)) row[c.key] = { id: v.id, name: String(v.name ?? "").slice(0, 200) };
    } else if (c.kind === "days") {
      const days = Array.isArray(v) ? DAYS.filter((d) => v.includes(d)) : [];
      if (days.length) row[c.key] = days;
    } else {
      const s = typeof v === "string" ? v.trim().slice(0, 300) : "";
      if (!s) continue;
      if (c.kind === "select") {
        if (c.options?.includes(s)) row[c.key] = s;
      } else if (c.kind === "date") {
        if (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))) row[c.key] = s;
      } else if (c.kind === "number") {
        const n = Number(s);
        if (!Number.isFinite(n) || (c.min != null && n < c.min) || (c.max != null && n > c.max)) throw new Error(`${where}: “${c.label}” ต้องเป็นตัวเลข ${c.min ?? 0}–${c.max ?? "…"}`);
        row[c.key] = String(n);
      } else row[c.key] = c.kind === "tid" ? s.toUpperCase() : s;
    }
  }
  return row;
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
    if (f.type === "rows") {
      let rows: unknown;
      try {
        rows = JSON.parse(String(formData.get(name) ?? "[]"));
      } catch {
        throw new Error(`ข้อมูล “${f.label}” ไม่ถูกต้อง`);
      }
      const clean = (Array.isArray(rows) ? rows : []).slice(0, 100).flatMap((r: unknown, i) => {
        const row = cleanRow(f.cols, (r ?? {}) as Row, `${f.item} ${i + 1}`);
        return Object.keys(row).length ? [row] : [];
      });
      if (clean.length) out[f.key] = clean;
      continue;
    }
    const raw = String(formData.get(name) ?? "").trim();
    if (!raw) continue;
    if (f.type === "map") {
      if (!mapHref(raw)) throw new Error("ตำแหน่งต้องเป็นลิงก์จาก Google Maps หรือพิกัด เช่น 13.7563, 100.5018");
      out[f.key] = raw.slice(0, 1000);
    } else if (f.type === "number") {
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error(`“${f.label}” ต้องเป็นตัวเลข`);
      if (f.min != null && n < f.min) throw new Error(`“${f.label}” ต้องไม่น้อยกว่า ${f.min.toLocaleString()}`);
      if (f.max != null && n > f.max) throw new Error(`“${f.label}” ต้องไม่เกิน ${f.max.toLocaleString()}`);
      out[f.key] = String(n);
    } else if (f.type === "select") {
      if (f.options.includes(raw)) out[f.key] = raw;
    } else if (f.type === "yesno") {
      if ((f.options ?? YES_NO).includes(raw)) out[f.key] = raw;
    } else if (f.type === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) throw new Error(`“${f.label}” รูปแบบอีเมลไม่ถูกต้อง`);
      out[f.key] = raw.toLowerCase();
    } else {
      out[f.key] = raw.slice(0, f.type === "textarea" ? 4000 : 300);
    }
  }
  for (const f of spec.fields) if (!applies(whenOf(f), out)) delete out[f.key];
  return out;
}

export const dayText = (v: string) => new Date(`${v}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });

// คำตอบสำหรับแสดงผล (หน้าตรวจของแอดมิน / ใบสมัครที่ส่งแล้ว)
export function answerRows(spec: InputSpec, answers: Answers | null): { label: string; value: string; games?: GameRow[]; rows?: { cols: Col[]; items: Row[]; item: string }; href?: string }[] {
  if (spec.mode !== "form" || !answers) return [];
  return spec.fields
    .filter((f) => hasValue(answers[f.key]))
    .map((f) => {
      const v = answers[f.key];
      if (f.type === "games") {
        const rows = v as GameRow[];
        return { label: f.label, value: `${rows.reduce((n, r) => n + r.matches, 0)} แมตช์`, games: rows };
      }
      if (f.type === "rows") return { label: f.label, value: `${rowsOf(v).length} รายการ`, rows: { cols: f.cols, items: rowsOf(v), item: f.item } };
      if (f.type === "map") return { label: f.label, value: "เปิดใน Google Maps", href: mapHref(String(v)) ?? undefined };
      if (Array.isArray(v)) return { label: f.label, value: (v as string[]).join(", ") };
      if (f.type === "number") return { label: f.label, value: f.unit === "พ.ศ." ? `พ.ศ. ${v}` : `${Number(v).toLocaleString()}${f.unit ? ` ${f.unit}` : ""}` };
      if (f.type === "date") return { label: f.label, value: dayText(String(v)) };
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
