import { DEFAULT_FA_NAV, THAI_LEAGUE_URL } from "../fa-nav";
import { CS_COACHES, CS_TEAMS } from "../changsuek";
import { BOARD, BOARD_TERM, CONTACT, DOCUMENTS } from "../fa-home";
import { SPONSORS } from "../sponsors";
import type { DocKey } from "./docs";

// ค่าเริ่มต้นของทุกหัวข้อ = ข้อมูลที่เว็บใช้อยู่ก่อนมีหลังบ้าน (ไฟล์ข้อมูลในโค้ด) — หัวข้อที่ยังไม่เคยบันทึกจากหลังบ้านใช้ค่านี้
// กด "คืนค่าเริ่มต้น" ในหลังบ้าน = ลบแถวในฐานข้อมูล กลับมาใช้ค่านี้

export const MAP_URL_DEFAULT = "https://www.google.com/maps/search/?api=1&query=House+of+Thai+Football";

export const QUICK_LINKS_DEFAULT = [
  { label: "ลีก-การแข่งขัน", sub: "โปรแกรม ผล และตารางคะแนนไทยลีก", href: THAI_LEAGUE_URL, external: true },
  { label: "ฝ่ายเทคนิค", sub: "งานพัฒนาฟุตบอลไทย", href: "/technical", external: false },
  { label: "เอกสารดาวน์โหลด", sub: "ข้อบังคับ ระเบียบ และแบบฟอร์ม", href: "/documents", external: false },
  { label: "ติดต่อสมาคมฯ", sub: "ที่อยู่ เบอร์โทร และอีเมล", href: "/contact", external: false },
];

export function docDefault(key: DocKey): Record<string, unknown> {
  switch (key) {
    case "menu":
      return { items: DEFAULT_FA_NAV.map((n) => ({ label: n.label, href: n.href, external: !!n.external, dropdown: n.dropdown ?? null, children: (n.children ?? []).map((c) => ({ ...c, external: !!c.external })) })) };
    case "quicklinks":
      return { items: QUICK_LINKS_DEFAULT };
    case "coaches":
      return { items: CS_COACHES };
    case "board":
      return { term: BOARD_TERM, groups: BOARD };
    case "documents":
      return { items: DOCUMENTS.map((d) => ({ ...d, href: d.href ?? null })) };
    case "contact":
      return { address: CONTACT.address, phone: CONTACT.phone, email: CONTACT.email, mapUrl: MAP_URL_DEFAULT };
    case "sponsors":
      return { items: SPONSORS };
  }
}

export const baseTeam = (slug: string) => CS_TEAMS.find((t) => t.slug === slug);

export function teamDefault(slug: string): Record<string, unknown> | null {
  const t = baseTeam(slug);
  if (!t) return null;
  return { name: t.name, short: t.short, squadNote: t.squadNote, players: t.players, staff: t.staff, fixtures: t.fixtures, callups: t.callups ?? [], coaches: t.coaches ?? [] };
}
