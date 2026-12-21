import type { Field, Option } from "./fields";
import { NT_MEN, NT_WOMEN } from "../nt-labels";

// หัวข้อเนื้อหาของเว็บ FA Thailand ที่แก้ได้จากหลังบ้าน (/fa-admin) — แต่ละหัวข้อเก็บเป็นแถวเดียวในตาราง fa_content (key = ชื่อหัวข้อ)
// ยังไม่เคยบันทึก = ใช้ค่าเริ่มต้นในโค้ด (lib/fa-cms/defaults.ts) · ไฟล์นี้ไม่ดึงข้อมูลชุดใหญ่ จึงใช้ในหน้าแอดมินฝั่งเบราว์เซอร์ได้

// ---------- ข่าว ----------
export const NEWS_CATEGORIES: Option[] = [
  { value: "fa", label: "ข่าวสมาคมฯ" },
  { value: "men", label: NT_MEN },
  { value: "women", label: NT_WOMEN },
];
export const newsCategoryLabel = (c: string) => NEWS_CATEGORIES.find((o) => o.value === c)?.label ?? "ข่าวสมาคมฯ";
// ข่าวปักหมุด "เรื่องเด่นของสมาคมฯ" (หน้าแรก + /highlights) ได้สูงสุด 3 ข่าว — ปักไม่ครบ ช่องที่เหลือสุ่มจากข่าวอื่นที่มีภาพ
export const MAX_HIGHLIGHTS = 3;
// สไลด์ภาพใหญ่ส่วนบนสุดของหน้าแรก — ไม่ได้เลือกเลย = ใช้ข่าวล่าสุดที่มีภาพปก 5 ข่าว
export const MAX_HERO = 8;
export const HERO_FALLBACK = 5;

// ---------- ช่องที่ใช้ซ้ำ ----------
const POS: Option[] = [
  { value: "GK", label: "GK ผู้รักษาประตู" },
  { value: "DF", label: "DF กองหลัง" },
  { value: "MF", label: "MF กองกลาง" },
  { value: "FW", label: "FW กองหน้า" },
];
const link = (label = "ลิงก์"): Field[] => [
  { key: "label", label: "ข้อความ", type: "text", required: true },
  { key: "href", label, type: "url", required: true, placeholder: "/contact หรือ https://…", hint: "ในเว็บนี้ขึ้นต้นด้วย / · เว็บอื่นขึ้นต้นด้วย https://" },
  { key: "external", label: "เปิดในแท็บใหม่", type: "bool" },
];
const COACH_FIELDS: Field[] = [
  { key: "name", label: "ชื่อ", type: "text", required: true },
  { key: "nameEn", label: "ชื่อภาษาอังกฤษ", type: "text" },
  { key: "country", label: "สัญชาติ", type: "text" },
  { key: "period", label: "ช่วงเวลาคุมทีม", type: "text", required: true, placeholder: "2567–ปัจจุบัน" },
  { key: "p", label: "คุม (นัด)", type: "number" },
  { key: "w", label: "ชนะ", type: "number" },
  { key: "d", label: "เสมอ", type: "number" },
  { key: "l", label: "แพ้", type: "number" },
  { key: "pct", label: "% ชนะ", type: "number" },
  { key: "honours", label: "ผลงาน (บรรทัดละรายการ)", type: "tags" },
  { key: "photo", label: "รูป", type: "image", photo: true },
];

// ---------- ทีมชาติแต่ละชุด (key = team:<slug>) ----------
// ช่องที่ไม่อยู่ในรายการนี้ (รหัสทีม ที่อยู่หน้า กลุ่มทีม) คงตามค่าเดิมเสมอ — ที่อยู่หน้าทีมไม่เปลี่ยน ลิงก์เดิมใช้ได้ตลอด
export const TEAM_FIELDS: Field[] = [
  { key: "name", label: "ชื่อทีม (เต็ม)", type: "text", required: true },
  { key: "short", label: "ชื่อย่อ (บนเมนูและการ์ด)", type: "text", required: true },
  { key: "squadNote", label: "หมายเหตุรายชื่อ", type: "textarea", hint: "แสดงใต้รายชื่อนักฟุตบอล เช่น ชุดที่ประกาศสำหรับรายการไหน" },
  {
    key: "players",
    label: "นักฟุตบอล",
    item: "นักฟุตบอล",
    summary: ["no", "name", "pos", "club"],
    fields: [
      { key: "no", label: "เบอร์", type: "text" },
      { key: "pos", label: "ตำแหน่ง", type: "select", options: POS },
      { key: "name", label: "ชื่อ", type: "text", required: true },
      { key: "nameEn", label: "ชื่อภาษาอังกฤษ", type: "text" },
      { key: "dob", label: "วันเกิด", type: "date" },
      { key: "club", label: "สโมสร", type: "text" },
      { key: "caps", label: "ลงเล่น (นัด)", type: "number" },
      { key: "goals", label: "ประตู", type: "number" },
      {
        key: "captain",
        label: "กัปตัน",
        type: "select",
        options: [
          { value: "captain", label: "กัปตันทีม" },
          { value: "vice", label: "รองกัปตัน" },
        ],
      },
      { key: "photo", label: "รูป", type: "image", photo: true },
    ],
    type: "list",
  },
  {
    key: "staff",
    label: "ทีมงานผู้ฝึกสอน",
    item: "ตำแหน่ง",
    summary: ["role"],
    type: "list",
    fields: [
      { key: "role", label: "ตำแหน่ง", type: "text", required: true, placeholder: "หัวหน้าผู้ฝึกสอน" },
      { key: "people", label: "รายชื่อ", item: "คน", summary: ["name"], type: "list", fields: [{ key: "name", label: "ชื่อ", type: "text", required: true }, { key: "photo", label: "รูป", type: "image", photo: true }] },
    ],
  },
  {
    key: "fixtures",
    label: "โปรแกรมและผลการแข่งขัน",
    item: "นัด",
    summary: ["date", "home", "away", "score"],
    type: "list",
    hint: "ใส่ผลแล้ว (ชนะ/เสมอ/แพ้) = นับเป็นผลการแข่งขัน · ยังไม่ใส่ผล = นัดถัดไป",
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
  {
    key: "callups",
    label: "ประวัติการเรียกตัว",
    item: "ครั้ง",
    summary: ["title", "period"],
    type: "list",
    fields: [
      { key: "title", label: "รายการ/ภารกิจ", type: "text", required: true },
      { key: "period", label: "ช่วงเวลา", type: "text", required: true },
      { key: "venue", label: "สถานที่", type: "text" },
      {
        key: "players",
        label: "รายชื่อที่ถูกเรียก",
        item: "คน",
        summary: ["name", "pos", "club"],
        type: "list",
        fields: [
          { key: "name", label: "ชื่อ", type: "text", required: true },
          { key: "pos", label: "ตำแหน่ง", type: "select", options: POS },
          { key: "club", label: "สโมสร", type: "text" },
        ],
      },
    ],
  },
  { key: "coaches", label: "ทำเนียบหัวหน้าผู้ฝึกสอนของทีมนี้", item: "หัวหน้าผู้ฝึกสอน", summary: ["name", "period"], type: "list", fields: COACH_FIELDS, hint: "เรียงจากคนแรกถึงคนล่าสุด" },
];

// ---------- หัวข้ออื่น ----------
export type DocKey = "menu" | "quicklinks" | "coaches" | "board" | "documents" | "contact" | "sponsors";

export type DocDef = { title: string; desc: string; site: string; fields: Field[] };

export const FA_DOCS: Record<DocKey, DocDef> = {
  menu: {
    title: "แถบเมนู",
    desc: "เมนูบนสุดของทุกหน้าในเว็บ FA Thailand — ชี้ที่เมนูที่มีเมนูย่อยแล้วแผงจะเลื่อนลงมา",
    site: "/",
    fields: [
      {
        key: "items",
        label: "เมนู (เรียงจากซ้ายไปขวา)",
        item: "เมนู",
        summary: ["label", "href"],
        type: "list",
        max: 8,
        fields: [
          ...link(),
          {
            key: "dropdown",
            label: "แผงเลื่อนลง",
            type: "select",
            options: [{ value: "teams", label: "ทีมชาติไทยทุกชุด (อัตโนมัติตามรายชื่อทีม)" }],
            hint: "ไม่เลือก = ใช้เมนูย่อยด้านล่าง (ถ้ามี)",
          },
          { key: "children", label: "เมนูย่อย", item: "เมนูย่อย", summary: ["label"], type: "list", max: 12, fields: link() },
        ],
      },
    ],
  },
  quicklinks: {
    title: "ลิงก์ด่วนหน้าแรก",
    desc: "แถวลิงก์เลขลำดับ 01–04 ในหน้าแรก",
    site: "/",
    fields: [
      {
        key: "items",
        label: "ลิงก์",
        item: "ลิงก์",
        summary: ["label"],
        type: "list",
        max: 8,
        fields: [
          { key: "label", label: "ข้อความ", type: "text", required: true },
          { key: "sub", label: "คำอธิบายสั้น", type: "text" },
          { key: "href", label: "ลิงก์", type: "url", required: true },
          { key: "external", label: "เปิดในแท็บใหม่", type: "bool" },
        ],
      },
    ],
  },
  coaches: {
    title: "ทำเนียบโค้ชทีมชาติชุดใหญ่",
    desc: "หัวหน้าผู้ฝึกสอนฟุตบอลชาย ทีมชาติไทยชุดใหญ่ทุกยุค — คนสุดท้ายของรายการคือคนปัจจุบัน",
    site: "/thailand-national-football-team/coaches",
    fields: [{ key: "items", label: "หัวหน้าผู้ฝึกสอน (เรียงจากยุคแรกถึงปัจจุบัน)", item: "หัวหน้าผู้ฝึกสอน", summary: ["name", "period"], type: "list", fields: COACH_FIELDS }],
  },
  board: {
    title: "สภากรรมการ",
    desc: "นายกสมาคมฯ สภากรรมการ และผู้บริหาร (หน้าแรก + หน้าโครงสร้างองค์กร)",
    site: "/organization",
    fields: [
      { key: "term", label: "วาระ", type: "text", required: true, placeholder: "2567–2571" },
      {
        key: "groups",
        label: "กลุ่ม",
        item: "กลุ่ม",
        summary: ["title"],
        type: "list",
        fixed: true,
        fields: [
          { key: "key", label: "รหัสกลุ่ม", type: "text", required: true },
          { key: "title", label: "ชื่อกลุ่ม", type: "text", required: true },
          {
            key: "members",
            label: "รายชื่อ",
            item: "คน",
            summary: ["name", "role"],
            type: "list",
            fields: [
              { key: "name", label: "ชื่อ", type: "text", required: true },
              { key: "role", label: "ตำแหน่ง", type: "text", required: true, hint: "หน้าแรกแสดงคนที่มีตำแหน่ง “อุปนายก” ในกลุ่มสภากรรมการ" },
              { key: "photo", label: "รูป", type: "image" },
            ],
          },
        ],
      },
    ],
  },
  documents: {
    title: "เอกสารและระเบียบ",
    desc: "รายการในหน้าเอกสาร — ไม่ใส่ลิงก์ไฟล์ ปุ่มจะเป็นการขอเอกสารทางอีเมลของสมาคมฯ",
    site: "/documents",
    fields: [
      {
        key: "items",
        label: "เอกสาร",
        item: "เอกสาร",
        summary: ["code", "title"],
        type: "list",
        fields: [
          { key: "code", label: "รหัส", type: "text", placeholder: "DOC-05" },
          { key: "type", label: "ประเภท", type: "text", required: true, placeholder: "ระเบียบ" },
          { key: "title", label: "ชื่อเอกสาร", type: "text", required: true },
          { key: "href", label: "ลิงก์ไฟล์", type: "url", hint: "เว้นว่าง = ขอเอกสารทางอีเมล" },
        ],
      },
    ],
  },
  contact: {
    title: "ติดต่อสมาคมฯ",
    desc: "ที่อยู่ เบอร์โทร และอีเมล (หน้าติดต่อ · ท้ายทุกหน้า · แบบฟอร์มส่งข้อความ)",
    site: "/contact",
    fields: [
      { key: "address", label: "ที่อยู่", type: "textarea", required: true },
      { key: "phone", label: "โทรศัพท์", type: "text", required: true, hint: "ปุ่มโทรใช้ตัวเลขในช่องนี้อัตโนมัติ" },
      { key: "email", label: "อีเมล", type: "text", required: true },
      { key: "mapUrl", label: "ลิงก์แผนที่", type: "url", placeholder: "https://maps.google.com/…" },
    ],
  },
  sponsors: {
    title: "ผู้สนับสนุน",
    desc: "แถบโลโก้ท้ายหน้าเว็บ FA Thailand และหน้าผู้สนับสนุน (ภาพแนวนอน 800×350)",
    site: "/sponsors",
    fields: [
      {
        key: "items",
        label: "ผู้สนับสนุน",
        item: "แบรนด์",
        summary: ["name", "tier"],
        type: "list",
        fields: [
          { key: "name", label: "ชื่อแบรนด์", type: "text", required: true },
          { key: "logo", label: "โลโก้", type: "image" },
          {
            key: "tier",
            label: "แถว",
            type: "select",
            required: true,
            options: [
              { value: "main", label: "ผู้สนับสนุนหลัก (โลโก้ใหญ่)" },
              { value: "partner", label: "พันธมิตร" },
            ],
          },
        ],
      },
    ],
  },
};

export const isDocKey = (k: string): k is DocKey => k in FA_DOCS;
export const teamKey = (slug: string) => `team:${slug}`;
