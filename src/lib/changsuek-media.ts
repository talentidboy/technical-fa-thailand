// ภาพและป้ายของทีมชาติแต่ละชุด (ใช้ในหน้าเลือกทีม หน้าหลักฟุตบอลทีมชาติไทย และหัวหน้าทีม)
// ใช้ภาพจากข่าวทางการของสมาคมฯ เฉพาะชุดที่มีภาพของชุดนั้นจริง — ชุดที่ไม่มีภาพใช้กราฟิกสนาม (ไม่เอาภาพชุดอื่นมาแทน)
import type { CsTeam } from "./changsuek";
import { FA_ARTICLES } from "./fa-articles";

export type CsCat = "men" | "women" | "futsal" | "beach";
export const CS_CATS: { key: CsCat; label: string; en: string }[] = [
  { key: "men", label: "ฟุตบอลชาย", en: "MEN" },
  { key: "women", label: "ฟุตบอลหญิง", en: "WOMEN" },
  { key: "futsal", label: "ฟุตซอล", en: "FUTSAL" },
  { key: "beach", label: "ฟุตบอลชายหาด", en: "BEACH" },
];

export const csCat = (t: CsTeam): CsCat => (t.group === "ฟุตซอล" ? "futsal" : t.group === "ฟุตบอลชายหาด" ? "beach" : t.group === "ฟุตบอลหญิง" ? "women" : "men");

// ป้ายตัวอังกฤษตัวโต (ฟอนต์สมาคมฯ มีเฉพาะ A–Z กับตัวเลข)
const BADGE: Record<string, string> = {
  men: "SENIOR",
  women: "SENIOR",
  u23: "U23",
  u20: "U20",
  u19: "U19",
  u17: "U17",
  u16: "U16",
  u15: "U15",
  wu20: "U20",
  wu17: "U17",
  futsal: "FUTSAL",
  wfutsal: "FUTSAL",
  beach: "BEACH",
};
export const csBadge = (t: CsTeam) => BADGE[t.key] ?? t.short;

// ชื่อชุดภาษาไทยแบบสั้น
const TITLE: Record<string, string> = {
  men: "ฟุตบอลชาย ทีมชาติไทย ชุดใหญ่",
  women: "ฟุตบอลหญิง ทีมชาติไทย ชุดใหญ่",
  futsal: "ฟุตซอลชาย ทีมชาติไทย",
  wfutsal: "ฟุตซอลหญิง ทีมชาติไทย",
  beach: "ฟุตบอลชายหาด ทีมชาติไทย",
  wu20: "ฟุตบอลหญิง ทีมชาติไทย U20",
  wu17: "ฟุตบอลหญิง ทีมชาติไทย U17",
};
export const csTitle = (t: CsTeam) => TITLE[t.key] ?? `ฟุตบอลชาย ทีมชาติไทย ${t.short}`;

// ภาพทีม: รหัสข่าวที่ใช้ภาพปก
const PHOTO_ARTICLE: Record<string, string> = { men: "dimKH", women: "WkLHn", u17: "BGkt3", wu17: "7K_V7" };
export const csTeamPhoto = (t: CsTeam) => FA_ARTICLES.find((a) => a.id === PHOTO_ARTICLE[t.key])?.cover?.src ?? null;

// นักเตะ 5 คนสำหรับแถวตัวใหญ่: เลือกคนที่ติดทีมมากที่สุดที่มีภาพไดคัด แล้ววางคนที่มากที่สุดไว้กลาง
export type CsLinePlayer = { name: string; no: string | null; src: string; w: number; h: number };
export function lineupOf(t: CsTeam): CsLinePlayer[] {
  const top = t.players
    .filter((p) => p.photo?.cut && p.photo.size)
    .sort((a, b) => (b.caps ?? 0) - (a.caps ?? 0))
    .slice(0, 5)
    .map((p) => ({ name: p.name, no: p.no, src: p.photo!.src, w: p.photo!.size![0], h: p.photo!.size![1] }));
  return top.length < 5 ? [] : [top[3], top[1], top[0], top[2], top[4]];
}
