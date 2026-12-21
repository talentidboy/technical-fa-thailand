import type { Field, Option } from "./fields";
import { NT_MEN, NT_WOMEN } from "../nt-labels";

// หัวข้อเนื้อหาของเว็บ FA Thailand ที่แก้ได้จากหลังบ้าน (/fa-admin) — แต่ละหัวข้อเก็บเป็นแถวเดียวในตาราง fa_content (key = ชื่อหัวข้อ)
// ยังไม่เคยบันทึก = ใช้ค่าเริ่มต้นในโค้ด (lib/fa-cms/defaults.ts) · ไฟล์นี้ไม่ดึงข้อมูลชุดใหญ่ จึงใช้ในหน้าแอดมินฝั่งเบราว์เซอร์ได้
// แถบเมนู ลิงก์ด่วนหน้าแรก และสภากรรมการ ใช้ข้อมูลในโค้ดเท่านั้น (ไม่มีหน้าแก้ในหลังบ้าน)

// ---------- ข่าว ----------
export const NEWS_CATEGORIES: Option[] = [
  { value: "fa", label: "ข่าวสมาคมฯ" },
  { value: "men", label: NT_MEN },
  { value: "women", label: NT_WOMEN },
];
export const newsCategoryLabel = (c: string) => NEWS_CATEGORIES.find((o) => o.value === c)?.label ?? "ข่าวสมาคมฯ";
// ข่าวปักหมุด "เรื่องเด่นของสมาคมฯ" (หน้าแรก + /highlights) ได้สูงสุด 3 ข่าว — ปักไม่ครบ ช่องที่เหลือสุ่มจากข่าวอื่นที่มีภาพ
export const MAX_HIGHLIGHTS = 3;
// สไลด์ข่าวส่วนบนสุดของหน้าแรก: ขึ้นครบทุกข่าวที่ติ๊กในหลังบ้าน (ติ๊กได้สูงสุด 5) — ไม่ได้เลือกเลย = ใช้ข่าวล่าสุดที่มีภาพปก 3 ข่าว
export const MAX_HERO = 5;
export const HERO_FALLBACK = 3;

// ---------- ทำเนียบโค้ช (ชุดใหญ่ + ทีมที่มีทำเนียบของตัวเอง) ----------
const COACH_FIELDS: Field[] = [
  { key: "name", label: "ชื่อ", type: "text", required: true },
  { key: "nameEn", label: "ชื่อภาษาอังกฤษ", type: "text" },
  { key: "country", label: "สัญชาติ", type: "text" },
  { key: "period", label: "ช่วงที่คุมทีม", type: "text", required: true, placeholder: "2567–ปัจจุบัน" },
  { key: "p", label: "คุม (นัด)", type: "number" },
  { key: "w", label: "ชนะ", type: "number" },
  { key: "d", label: "เสมอ", type: "number" },
  { key: "l", label: "แพ้", type: "number" },
  { key: "pct", label: "% ชนะ", type: "number" },
  { key: "honours", label: "ผลงาน (บรรทัดละรายการ)", type: "tags" },
  { key: "photo", label: "รูป", type: "image", photo: true },
];

// ---------- ทีมชาติแต่ละชุด: ทีมงาน · โปรแกรมแข่ง · ทำเนียบโค้ช (key = team:<slug>:<ส่วน>) ----------
// รายชื่อนักฟุตบอลและประวัติการเรียกตัวไม่อยู่ที่นี่ — อยู่ในฐานข้อมูลนักฟุตบอล/รอบเรียกตัว (lib/fa-cms/nt.ts)
export type TeamPart = "staff" | "fixtures" | "coaches";
export const TEAM_PARTS: Record<TeamPart, { title: string; desc: string; item: string; fields: Field[] }> = {
  staff: {
    title: "ทีมงาน",
    desc: "ผู้ฝึกสอนและเจ้าหน้าที่ทีม เรียงตามที่ต้องการให้แสดง — คนแรกที่เป็นหัวหน้าผู้ฝึกสอนแสดงบนหัวหน้าทีม",
    item: "คน",
    fields: [
      { key: "role", label: "ตำแหน่ง", type: "text", required: true, placeholder: "หัวหน้าผู้ฝึกสอน" },
      { key: "name", label: "ชื่อ", type: "text", required: true },
      { key: "photo", label: "รูป", type: "image", photo: true },
    ],
  },
  fixtures: {
    title: "โปรแกรมแข่ง",
    desc: "ใส่ผล (ชนะ/เสมอ/แพ้) แล้ว = ผลการแข่งขัน · ยังไม่ใส่ผล = นัดถัดไป",
    item: "นัด",
    fields: [
      { key: "date", label: "วันที่", type: "date" },
      { key: "comp", label: "รายการ", type: "text", required: true },
      { key: "home", label: "เจ้าบ้าน", type: "text", required: true },
      { key: "away", label: "ทีมเยือน", type: "text", required: true },
      { key: "score", label: "สกอร์", type: "text", placeholder: "2–1" },
      {
        key: "result",
        label: "ผลของไทย",
        type: "select",
        options: [
          { value: "W", label: "ชนะ" },
          { value: "D", label: "เสมอ" },
          { value: "L", label: "แพ้" },
        ],
      },
      { key: "city", label: "เมือง", type: "text" },
      { key: "venue", label: "สนาม", type: "text" },
    ],
  },
  coaches: {
    title: "ทำเนียบโค้ช",
    desc: "หัวหน้าผู้ฝึกสอนของทีมนี้ทุกยุค เรียงจากคนแรกถึงคนปัจจุบัน",
    item: "หัวหน้าผู้ฝึกสอน",
    fields: COACH_FIELDS,
  },
};
export const isTeamPart = (p: string): p is TeamPart => p in TEAM_PARTS;
export const teamPartKey = (slug: string, part: TeamPart) => `team:${slug}:${part}`;
export function parseTeamPartKey(key: string): { slug: string; part: TeamPart } | null {
  const m = key.match(/^team:([a-z0-9-]+):([a-z]+)$/);
  return m && isTeamPart(m[2]) ? { slug: m[1], part: m[2] } : null;
}

// ---------- หัวข้ออื่น ----------
export type DocKey = "coaches" | "documents" | "contact" | "sponsors";

// list = หัวข้อที่เป็นรายการ (แก้เป็นแถว) · ไม่ใช่ list = ฟอร์มช่องเดียวจบ
export type DocDef = { title: string; desc: string; site: string; item?: string; fields: Field[] };

export const FA_DOCS: Record<DocKey, DocDef> = {
  coaches: {
    title: "ทำเนียบโค้ชชุดใหญ่",
    desc: "หัวหน้าผู้ฝึกสอนฟุตบอลชาย ทีมชาติไทยชุดใหญ่ทุกยุค เรียงจากยุคแรกถึงคนปัจจุบัน (คนสุดท้าย = คนปัจจุบัน)",
    site: "/thailand-national-team/coaches",
    item: "หัวหน้าผู้ฝึกสอน",
    fields: COACH_FIELDS,
  },
  documents: {
    title: "เอกสาร",
    desc: "รายการในหน้าเอกสาร — ไม่ใส่ลิงก์ไฟล์ ปุ่มจะเป็นการขอเอกสารทางอีเมลของสมาคมฯ",
    site: "/documents",
    item: "เอกสาร",
    fields: [
      { key: "code", label: "รหัส", type: "text", placeholder: "DOC-05" },
      { key: "type", label: "ประเภท", type: "text", required: true, placeholder: "ระเบียบ" },
      { key: "title", label: "ชื่อเอกสาร", type: "text", required: true },
      { key: "href", label: "ลิงก์ไฟล์", type: "url", placeholder: "https://…" },
    ],
  },
  contact: {
    title: "ติดต่อสมาคมฯ",
    desc: "แสดงในหน้าติดต่อ ท้ายทุกหน้า และแบบฟอร์มส่งข้อความ",
    site: "/contact",
    fields: [
      { key: "address", label: "ที่อยู่", type: "textarea", required: true },
      { key: "phone", label: "โทรศัพท์", type: "text", required: true, hint: "ปุ่มโทรใช้ตัวเลขในช่องนี้อัตโนมัติ (หลายเบอร์ใช้เบอร์แรก)" },
      { key: "email", label: "อีเมล", type: "text", required: true },
      { key: "mapUrl", label: "ลิงก์แผนที่", type: "url", placeholder: "https://maps.google.com/…" },
    ],
  },
  sponsors: {
    title: "ผู้สนับสนุน",
    desc: "แถบโลโก้ท้ายหน้าเว็บและหน้าผู้สนับสนุน — โลโก้แนวนอนพื้นโปร่งใส ขนาดประมาณ 800×350",
    site: "/sponsors",
    item: "แบรนด์",
    fields: [
      { key: "logo", label: "โลโก้", type: "image" },
      { key: "name", label: "ชื่อแบรนด์", type: "text", required: true },
      {
        key: "tier",
        label: "แถว",
        type: "select",
        required: true,
        options: [
          { value: "main", label: "ผู้สนับสนุนหลัก" },
          { value: "partner", label: "พันธมิตร" },
        ],
      },
    ],
  },
};

export const isDocKey = (k: string): k is DocKey => k in FA_DOCS;

// รูปแบบข้อมูลที่เก็บจริงของหัวข้อ: หัวข้อแบบรายการเก็บเป็น { items: [...] } · หัวข้อแบบฟอร์มเก็บตามช่อง
export const docShape = (d: { title: string; item?: string; fields: Field[] }): Field[] => (d.item ? [{ key: "items", label: d.title, type: "list", item: d.item, fields: d.fields }] : d.fields);
