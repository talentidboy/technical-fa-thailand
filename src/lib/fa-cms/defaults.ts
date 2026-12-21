import { THAI_LEAGUE_URL } from "../fa-nav";
import { CS_COACHES, CS_TEAMS } from "../changsuek";
import { CONTACT, DOCUMENTS } from "../fa-home";
import { SPONSORS } from "../sponsors";
import type { DocKey, TeamPart } from "./docs";

// ค่าเริ่มต้นของทุกหัวข้อ = ข้อมูลที่เว็บใช้อยู่ก่อนมีหลังบ้าน (ไฟล์ข้อมูลในโค้ด) — หัวข้อที่ยังไม่เคยบันทึกจากหลังบ้านใช้ค่านี้
// กด "คืนค่าเริ่มต้น" ในหลังบ้าน = ลบแถวในฐานข้อมูล กลับมาใช้ค่านี้

export const MAP_URL_DEFAULT = "https://www.google.com/maps/search/?api=1&query=House+of+Thai+Football";

// ลิงก์ด่วนหน้าแรก (ไม่มีหน้าแก้ในหลังบ้าน)
export const QUICK_LINKS = [
  { label: "ลีก-การแข่งขัน", sub: "โปรแกรม ผล และตารางคะแนนไทยลีก", href: THAI_LEAGUE_URL, external: true },
  { label: "ฝ่ายเทคนิค", sub: "งานพัฒนาฟุตบอลไทย", href: "/technical", external: false },
  { label: "เอกสารดาวน์โหลด", sub: "ข้อบังคับ ระเบียบ และแบบฟอร์ม", href: "/documents", external: false },
  { label: "ติดต่อสมาคมฯ", sub: "ที่อยู่ เบอร์โทร และอีเมล", href: "/contact", external: false },
];

export function docDefault(key: DocKey): Record<string, unknown> {
  switch (key) {
    case "coaches":
      return { items: CS_COACHES };
    case "documents":
      return { items: DOCUMENTS.map((d) => ({ ...d, href: d.href ?? null })) };
    case "contact":
      return { address: CONTACT.address, phone: CONTACT.phone, email: CONTACT.email, mapUrl: MAP_URL_DEFAULT };
    case "sponsors":
      return { items: SPONSORS };
  }
}

export const baseTeam = (slug: string) => CS_TEAMS.find((t) => t.slug === slug);

// ทีมงานเก็บเป็นแถวละคน (ตำแหน่ง · ชื่อ · รูป) — หน้าเว็บรวมคนที่ตำแหน่งเดียวกันติดกันเป็นกลุ่มเดียว
export function teamPartDefault(slug: string, part: TeamPart): Record<string, unknown> | null {
  const t = baseTeam(slug);
  if (!t) return null;
  switch (part) {
    case "staff":
      return { items: t.staff.flatMap((r) => r.people.map((p) => ({ role: r.role, name: p.name, photo: p.photo }))) };
    case "fixtures":
      return { items: t.fixtures };
    case "coaches":
      return { items: t.coaches ?? [] };
  }
}
