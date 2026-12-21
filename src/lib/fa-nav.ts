// แถบเมนูหลักของเว็บสมาคมฯ (หัวเว็บทุกหน้าในกลุ่ม (fa)) — ไม่ import อะไรที่ใหญ่ ใช้ได้ทั้ง server และ client
// dropdown "teams" = ชี้แล้วเลื่อนลงเป็นรายชื่อทีมชาติทุกชุด (สร้างจากข้อมูลทีมอัตโนมัติ) · children = ลิงก์ย่อยที่กำหนดเอง

export type FaNavLink = { label: string; href: string; external?: boolean };
export type FaNavItem = FaNavLink & { dropdown?: "teams" | null; children?: FaNavLink[] };

// ทีมชาติแบบย่อสำหรับเมนูดรอปดาวน์ (หัวเว็บสมาคมฯ และหัวเว็บทีมชาติ)
export type NavTeam = { slug: string; short: string; group: string };

export const THAI_LEAGUE_URL = "https://thaileague.co.th/224";

export const DEFAULT_FA_NAV: FaNavItem[] = [
  { label: "หน้าแรก", href: "/" },
  { label: "ฟุตบอลทีมชาติไทย", href: "/thailand-national-football-team", dropdown: "teams" },
  { label: "ลีก-การแข่งขัน", href: THAI_LEAGUE_URL, external: true },
  { label: "ฝ่ายเทคนิค", href: "/technical" },
  { label: "ติดต่อ", href: "/contact" },
];

// จัดทีมเป็นคอลัมน์ของเมนูดรอปดาวน์: ฟุตบอลชาย · ฟุตบอลหญิง · ฟุตซอล/ชายหาด
export function teamColumns(teams: NavTeam[]) {
  const cols = [
    { title: "ฟุตบอลชาย ทีมชาติไทย", teams: teams.filter((t) => t.group === "ฟุตบอลชาย") },
    { title: "ฟุตบอลหญิง ทีมชาติไทย", teams: teams.filter((t) => t.group === "ฟุตบอลหญิง") },
    { title: "ฟุตซอล · ฟุตบอลชายหาด", teams: teams.filter((t) => t.group !== "ฟุตบอลชาย" && t.group !== "ฟุตบอลหญิง") },
  ];
  return cols.filter((c) => c.teams.length > 0);
}

// ลิงก์ของเว็บทีมชาติ (แถวล่างของเมนูดรอปดาวน์)
export const NT_PAGES: FaNavLink[] = [
  { label: "หน้าหลักทีมชาติ", href: "/thailand-national-football-team" },
  { label: "โปรแกรม-ผล", href: "/thailand-national-football-team/matches" },
  { label: "ข่าว", href: "/thailand-national-football-team/news" },
  { label: "ทำเนียบโค้ช", href: "/thailand-national-football-team/coaches" },
];
