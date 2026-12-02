// เนื้อหาเว็บสมาคมฯ (หน้าแรก / และทุกหมวดใน src/app/(fa)) — แก้ข้อความ/รายการได้ที่ไฟล์นี้ที่เดียว
// ที่มา: ร่างหน้าเว็บของผู้ใช้ (fa_thailand_portal_modern_international_sports_upgrade.html)
// ไม่ใส่ข้อมูลสมมติที่จะดูเหมือนประกาศจริง (โปรแกรม/ผลการแข่งขัน รายชื่อนักเตะติดทีมชาติ ข่าว) — ส่วนนั้นขึ้น "รอข้อมูล" หรือดึงจากระบบจริง

import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const THAI_LEAGUE_URL = "https://thaileague.co.th/224";

export const CONTACT = {
  address: "อาคาร House of Thai Football เลขที่ 286 การกีฬาแห่งประเทศไทย (หัวหมาก) กรุงเทพฯ 10240",
  phone: "02-011-7177",
  phoneHref: "tel:020117177",
  email: "info@fathailand.org",
};

// หมวดของเว็บสมาคมฯ — แต่ละหมวดเป็นหน้าของตัวเอง (กดแล้วไปหน้านั้น) · ใช้ทั้งเมนู สารบัญ (drawer) การ์ดหน้าแรก และช่องค้นหา
export const SECTIONS = [
  { id: "highlights", href: "/highlights", no: "01", th: "ไฮไลต์", en: "News Update & Highlight", desc: "ข่าวอัปเดตหลักและประเด็นสำคัญประจำสัปดาห์" },
  { id: "news", href: "/news", no: "02", th: "ข่าวสาร", en: "News Hub", desc: "ศูนย์รวมข่าวสารและประกาศของสมาคมฯ แยกตามหมวดหมู่" },
  { id: "competitions", href: "/competitions", no: "03", th: "การแข่งขัน · ทีมชาติ · การอบรม", en: "Competitions & Teams", desc: "การแข่งขัน ทีมชาติไทย การอบรมผู้ฝึกสอนและผู้ตัดสิน และใบอนุญาตสโมสร" },
  { id: "jersey", href: "/jersey", no: "04", th: "ชุดแข่งขัน", en: "Jersey Campaign", desc: "แคมเปญชุดแข่งขันทีมชาติไทยและผู้สนับสนุน" },
  { id: "fifa", href: "/fifa-congress", no: "05", th: "FIFA Congress", en: "International", desc: "ฟีฟ่าคองเกรสและความร่วมมือกับ FIFA และ AFC" },
  { id: "about", href: "/about", no: "06", th: "เกี่ยวกับสมาคม", en: "About & Board", desc: "ประวัติ สภากรรมการ และฝ่ายงานของสมาคมฯ" },
  { id: "documents", href: "/documents", no: "07", th: "เอกสาร", en: "Downloads", desc: "ข้อบังคับ ระเบียบ และแบบฟอร์มดาวน์โหลด" },
  { id: "sponsors", href: "/sponsors", no: "08", th: "ผู้สนับสนุน", en: "Sponsors", desc: "ผู้สนับสนุนอย่างเป็นทางการของสมาคมฯ" },
  { id: "contact", href: "/contact", no: "09", th: "ติดต่อ", en: "Contact", desc: "ที่อยู่ เบอร์โทร อีเมล และแบบฟอร์มติดต่อ" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
export const section = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;

// ชื่อหน้า/คำอธิบาย/ภาพตัวอย่างลิงก์ของหน้าสมาคมฯ — ท้ายชื่อเป็น "FA Thailand" (ไม่ใช่ "FA Thailand Technical" ของฝ่ายเทคนิค)
export function faMeta({ title, description, path, image }: { title?: string; description: string; path: string; image?: string | null }): Metadata {
  const base = pageMeta({ description, path, image });
  const full = title ? `${title} | FA Thailand` : "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ | FA Thailand";
  return { ...base, title: full, openGraph: { ...base.openGraph, title: full }, twitter: { ...base.twitter, title: full } };
}

// หมวดข่าว — ข่าวในระบบที่ใส่ "แท็ก" ตรงกับชื่อหมวด (ภาษาอังกฤษตามนี้) จะขึ้นในหมวดนั้น
export const NEWS_CATEGORIES = [
  "National Team Men",
  "Announcement",
  "Development",
  "Competitions",
  "Youth & Grassroots",
  "Work for Thai Football",
  "Congress & Org",
];

export type DirectoryRow = { title: string; sub: string; badge: string; href?: string; external?: boolean };
export type DirectoryTab = { key: string; label: string; eyebrow: string; title: string; desc: string; rows: DirectoryRow[] };

export const DIRECTORY: DirectoryTab[] = [
  {
    key: "competitions",
    label: "การแข่งขัน",
    eyebrow: "Competitions & Fixtures",
    title: "การแข่งขันและโปรแกรม",
    desc: "โปรแกรมและผลการแข่งขันของทีมชาติไทยและรายการภายใต้การกำกับดูแลของสมาคมฯ",
    rows: [
      { title: "ไทยลีก — โปรแกรม ผลการแข่งขัน ตารางคะแนน", sub: "ลีกอาชีพ T1 · T2 · T3 — เว็บไซต์ thaileague.co.th", badge: "Thai League", href: THAI_LEAGUE_URL, external: true },
      { title: "โปรแกรมการแข่งขันทีมชาติไทย", sub: "ทุกรุ่นอายุ ฟุตซอล และฟุตบอลชายหาด", badge: "รอข้อมูล" },
      { title: "ผลการแข่งขันทีมชาติไทย", sub: "ผลการแข่งขันล่าสุดและสถิติ", badge: "รอข้อมูล" },
    ],
  },
  {
    key: "teams",
    label: "ทีมชาติไทย",
    eyebrow: "Thai Teams · Youth · Women",
    title: "ทีมชาติไทย อคาเดมี เยาวชน และฟุตบอลหญิง",
    desc: "การพัฒนาทีมชาติไทยทุกรุ่นอายุ ระบบอคาเดมี โครงการฟุตบอลเยาวชน และฟุตบอลหญิง",
    rows: [
      { title: "ทีมชาติไทย (ชาย / ฟุตซอล / ฟุตบอลชายหาด)", sub: "การเตรียมทีมและแข่งขันระดับนานาชาติ", badge: "กำลังจัดทำ" },
      { title: "Academy & Youth Football", sub: "ทำเนียบอคาเดมีที่ได้รับการรับรอง และโครงการเยาวชนทั่วประเทศ", badge: "Academy", href: "/academies" },
      { title: "ฟุตบอลหญิง", sub: "ยกระดับฟุตบอลหญิงทีมชาติไทยและการแข่งขันในประเทศ — G15 Women's Football Series", badge: "Women", href: "/g15-womens-series" },
    ],
  },
  {
    key: "coaching",
    label: "การอบรม · ผู้ตัดสิน",
    eyebrow: "Coaching Education & Referee",
    title: "การอบรมผู้ฝึกสอนและผู้ตัดสิน",
    desc: "ยกระดับผู้ฝึกสอนตามหลักสูตร AFC และพัฒนาผู้ตัดสินรวมถึงระบบ VAR",
    rows: [
      { title: "ศูนย์อบรมผู้ฝึกสอน (AFC PRO / A / B / C / G)", sub: "รุ่นที่เปิดรับสมัคร หลักสูตร และตรวจสอบใบอนุญาตผู้ฝึกสอน", badge: "Coaching", href: "/coach-center" },
      { title: "ผู้ตัดสินและ VAR", sub: "การอบรมผู้ตัดสิน ทดสอบสมรรถภาพ และมาตรฐานการตัดสิน", badge: "กำลังจัดทำ" },
    ],
  },
  {
    key: "licensing",
    label: "ใบอนุญาต · โครงการ",
    eyebrow: "Club Licensing & Projects",
    title: "ใบอนุญาตสโมสรและโครงการพัฒนา",
    desc: "กำกับดูแลมาตรฐานสโมสรอาชีพ และดำเนินโครงการพัฒนาร่วมกับองค์กรฟุตบอลระดับสากล",
    rows: [
      { title: "Club Licensing", sub: "ตรวจสอบและรับรองมาตรฐานสโมสรสมาชิกตามหลักเกณฑ์", badge: "กำลังจัดทำ" },
      { title: "Academy Licensing", sub: "ใบอนุญาตรับรองมาตรฐานอคาเดมี Bronze · Silver · Gold", badge: "Licensing", href: "/academies" },
      { title: "ฝ่ายเทคนิค", sub: "รวมทุกหมวดงานพัฒนาฟุตบอลไทยของฝ่ายเทคนิค", badge: "Technical", href: "/technical" },
    ],
  },
];

// ผู้สนับสนุนแคมเปญชุดแข่งขัน + โลโก้ผู้สนับสนุน (ยังเป็นตัวอักษร — มีไฟล์โลโก้จริงแล้วเปลี่ยนเป็นภาพได้)
export const SUPPORTERS = [
  { name: "บริษัท ช้างอินเตอร์เนชั่นแนล จำกัด", role: "ผู้สนับสนุนหลักแคมเปญ", tag: "Principal" },
  { name: "บริษัท วอริกซ์ สปอร์ต จำกัด (มหาชน)", role: "ผู้ผลิตชุดแข่งขันลิขสิทธิ์แท้", tag: "Official Kit" },
  { name: "บริษัท บีจี สปอร์ตส์ จำกัด", role: "พันธมิตรสื่อและการประชาสัมพันธ์", tag: "Broadcast" },
  { name: "บริษัท โตโยต้า มอเตอร์ ประเทศไทย จำกัด", role: "ผู้สนับสนุนการพัฒนาฟุตบอลไทย", tag: "Partner" },
  { name: "บริษัท เมืองไทยประกันภัย จำกัด (มหาชน)", role: "ผู้สนับสนุนด้านการคุ้มครองและสวัสดิการ", tag: "Partner" },
  { name: "บริษัท มอลเทน (ไทยแลนด์) จำกัด", role: "ผู้สนับสนุนอุปกรณ์และลูกฟุตบอล", tag: "Equipment" },
];
export const SPONSORS = [
  { name: "Chang", role: "Main Partner" },
  { name: "Warrix", role: "Official Kit" },
  { name: "BG Sports", role: "Broadcast" },
  { name: "Toyota", role: "Partner" },
  { name: "Muang Thai", role: "Partner" },
  { name: "Molten", role: "Official Ball" },
];

export const ABOUT = {
  lead: "ก่อตั้งขึ้นเมื่อปี พ.ศ. 2459 ในพระบรมราชูปถัมภ์ ทำหน้าที่กำกับดูแลกีฬาฟุตบอล ฟุตซอล และฟุตบอลชายหาด รวมถึงทีมชาติไทยทุกรุ่นอายุ ภายใต้ข้อบังคับสมาคมฯ ที่สอดคล้องกับ FIFA และ AFC",
  facts: [
    { k: "ก่อตั้ง", v: "พ.ศ. 2459 (1916)" },
    { k: "พระบรมราชูปถัมภ์", v: "ในพระบรมราชูปถัมภ์" },
    { k: "องค์กรกำกับดูแล", v: "FIFA · AFC · การกีฬาแห่งประเทศไทย" },
    { k: "ที่ตั้งสำนักงาน", v: "อาคาร House of Thai Football หัวหมาก" },
  ],
};

// คณะกรรมการ — ต้องยืนยันชื่อ/ตำแหน่งกับสมาคมฯ ก่อนเผยแพร่
export const COMMITTEE = [
  { name: "นางนวลพรรณ ล่ำซำ", role: "นายกสมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์", bio: "กำกับดูแลนโยบายภาพรวม การบริหารองค์กร การประสานงานกับ FIFA, AFC และการกีฬาแห่งประเทศไทย รวมถึงการสนับสนุนทีมชาติไทยทุกรุ่นอายุ" },
  { name: "นายปวิณ ภิรมย์ภักดี", role: "อุปนายกสมาคมฯ", bio: "ร่วมวางแนวทางการพัฒนาฟุตบอลลีกอาชีพ โครงสร้างพื้นฐานของสโมสรสมาชิก และความร่วมมือด้านการพัฒนากีฬาฟุตบอล" },
  { name: "นายอรรณพ สิงห์โตทอง", role: "อุปนายกสมาคมฯ", bio: "ร่วมขับเคลื่อนงานด้านการบริหารจัดการแข่งขัน การพัฒนาสโมสรสมาชิก และกิจกรรมของสมาคมฯ" },
  { name: "ดร.ชาญวิทย์ ผลชีวิน", role: "อุปนายกสมาคมฯ ฝ่ายเทคนิคและพัฒนา", bio: "กำกับดูแลฝ่ายเทคนิค หลักสูตรการอบรมผู้ฝึกสอนตามมาตรฐาน AFC และการพัฒนาศักยภาพนักกีฬาเยาวชน" },
];

export const DEPARTMENTS = [
  { name: "ฝ่ายทีมชาติ", en: "National Teams", desc: "วางแผนการเก็บตัว การแข่งขันระดับนานาชาติ และสนับสนุนทีมชาติไทย" },
  { name: "ฝ่ายเทคนิคและพัฒนา", en: "Technical", desc: "ดูแลหลักสูตรอบรมผู้ฝึกสอน AFC โครงการเยาวชน และฐานข้อมูลเทคนิค", href: "/technical" },
  { name: "ฝ่ายใบอนุญาตสโมสร", en: "Club Licensing", desc: "ตรวจสอบและรับรองมาตรฐานสโมสรสมาชิกตามเกณฑ์ที่กำหนด" },
  { name: "ฝ่ายพัฒนาผู้ตัดสิน", en: "Referee", desc: "อบรมผู้ตัดสิน ทดสอบสมรรถภาพ และกำกับดูแลมาตรฐานการตัดสิน" },
];

// เอกสาร — ยังไม่มีไฟล์จริง (ใส่ href เมื่อมีไฟล์)
export const DOCUMENTS: { code: string; type: string; title: string; href?: string }[] = [
  { code: "DOC-01", type: "ข้อบังคับ", title: "ข้อบังคับลักษณะปกครองของสมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์" },
  { code: "DOC-02", type: "ใบอนุญาตสโมสร", title: "ระเบียบว่าด้วยการขอรับใบอนุญาตสโมสร (Club Licensing Regulations)" },
  { code: "DOC-03", type: "การอบรม", title: "ใบสมัครและกำหนดการอบรมหลักสูตรผู้ฝึกสอน AFC", href: "/coach-center" },
  { code: "DOC-04", type: "กติกา", title: "กติกาการแข่งขันฟุตบอล (Laws of the Game — ฉบับแปลภาษาไทย)" },
];

export const POPUP = {
  title: "ประชาสัมพันธ์ข่าวสารและกำหนดการของสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ",
  text: "ติดตามประกาศสำคัญ รายชื่อนักฟุตบอลทีมชาติไทย ระเบียบการอบรมผู้ฝึกสอนและผู้ตัดสิน รวมถึงเอกสารทางการได้ตลอดเวลา",
};

export const PRIVACY =
  "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ คุ้มครองข้อมูลส่วนบุคคลของสมาชิก สโมสร นักกีฬา บุคลากร และผู้ใช้งานเว็บไซต์ตามกฎหมายว่าด้วยการคุ้มครองข้อมูลส่วนบุคคล และใช้ข้อมูลเพื่อภารกิจของสมาคมฯ เท่านั้น";

// คำถามที่พบบ่อย (หน้าแรก) — ตอบด้วยหน้าที่มีอยู่จริงในเว็บ
export const FAQ: { q: string; a: string; href: string; link: string; external?: boolean }[] = [
  { q: "สมัครอบรมผู้ฝึกสอนฟุตบอลได้ที่ไหน?", a: "สมัครออนไลน์ได้ที่ศูนย์อบรมผู้ฝึกสอน — ดูรุ่นที่เปิดรับสมัคร หลักสูตร AFC ทุกระดับ (G · C · B · A · PRO) และหลักสูตรเฉพาะทาง", href: "/coach-center", link: "ไปที่ศูนย์อบรมผู้ฝึกสอน" },
  { q: "ตรวจสอบใบอนุญาตผู้ฝึกสอนได้อย่างไร?", a: "ค้นหาด้วยชื่อหรือเลขที่ใบอนุญาตได้ที่หน้าตรวจสอบใบอนุญาตผู้ฝึกสอน", href: "/verify", link: "ตรวจสอบใบอนุญาต" },
  { q: "ดูโปรแกรมและผลการแข่งขันไทยลีกได้ที่ไหน?", a: "โปรแกรม ผลการแข่งขัน และตารางคะแนนลีกอาชีพ T1 · T2 · T3 อยู่ที่เว็บไซต์ไทยลีก", href: THAI_LEAGUE_URL, link: "ไปเว็บไทยลีก", external: true },
  { q: "อคาเดมีที่ได้รับการรับรองมีที่ไหนบ้าง?", a: "ดูรายชื่ออคาเดมีที่ได้รับใบอนุญาต Bronze · Silver · Gold ทั่วประเทศได้ที่ทำเนียบอคาเดมี", href: "/academies", link: "ดูทำเนียบอคาเดมี" },
  { q: "ติดตามข่าวและประกาศของสมาคมฯ ได้ที่ไหน?", a: "ข่าวสารและประกาศทั้งหมดของสมาคมฯ อยู่ที่หน้าข่าวสาร แยกตามหมวดหมู่", href: "/news", link: "ไปที่ข่าวสาร" },
  { q: "ติดต่อสมาคมฯ ได้ทางไหน?", a: `โทร ${CONTACT.phone} · อีเมล ${CONTACT.email} · ${CONTACT.address}`, href: "/contact", link: "ไปที่หน้าติดต่อ" },
];
