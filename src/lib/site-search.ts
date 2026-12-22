import { faArticleHref } from "@/lib/fa-articles";
import { SECTIONS, THAI_LEAGUE_URL, faNewsDate } from "@/lib/fa-home";
import { faCoaches, faDocuments, faNewsList, faNtNews, faTeams } from "@/lib/fa-cms/store";
import { coachHref, coachPeople } from "@/lib/nt-coaches";

// รายการที่ค้นหาได้จากปุ่มค้นหา (/ หรือ Ctrl+K) ของเว็บสมาคมฯ และเว็บฟุตบอลทีมชาติไทย
// เดิมฝังมากับทุกหน้า (ทีมชาติ ~650 รายการ ≈ ครึ่งหนึ่งของ HTML) — ตอนนี้ส่งเป็นไฟล์ JSON แยก (/api/search/*) โหลดเมื่อเปิดช่องค้นหา
export type SiteSearchItem = { title: string; sub: string; href: string; kind: string };

// ฟุตบอลทีมชาติไทย: หน้า · ทีม · นักเตะ (ชุดล่าสุด + เคยติดทีมปี 2025–26) · ทีมงาน · โค้ช · ข่าวทีมชาติ
export async function ntSearchItems(): Promise<SiteSearchItem[]> {
  const [CS_TEAMS, CS_COACHES, news] = await Promise.all([faTeams(), faCoaches(), faNtNews()]);
  const seen = new Set<string>();
  const players: SiteSearchItem[] = [];
  for (const t of CS_TEAMS) {
    for (const p of t.players) {
      const k = `${p.name}|${t.slug}`;
      if (seen.has(k)) continue;
      seen.add(k);
      players.push({ title: p.name, sub: [t.short, p.club].filter(Boolean).join(" · "), href: `/thailand-national-team/${t.slug}#squad`, kind: "นักเตะ" });
    }
  }
  for (const t of CS_TEAMS)
    for (const c of [...(t.callups ?? [])].reverse())
      for (const p of c.players) {
        const k = `${p.name}|${t.slug}`;
        if (seen.has(k)) continue;
        seen.add(k);
        players.push({ title: p.name, sub: `${t.short} · ${c.title}`, href: `/thailand-national-team/${t.slug}#callups`, kind: "นักเตะ" });
      }
  return [
    ...[
      ["/thailand-national-team", "ฟุตบอลทีมชาติไทย — หน้าหลัก"],
      ["/thailand-national-team/teams", "เลือกทีมชาติ"],
      ["/thailand-national-team/matches", "โปรแกรมและผลการแข่งขัน"],
      ["/thailand-national-team/news", "ข่าวฟุตบอลทีมชาติไทย"],
      ["/thailand-national-team/coaches", "ทำเนียบหัวหน้าผู้ฝึกสอน"],
    ].map(([href, title]) => ({ title, sub: "หน้า", href, kind: "หน้า" })),
    ...CS_TEAMS.map((t) => ({ title: t.name, sub: `${t.short} · ${t.group}`, href: `/thailand-national-team/${t.slug}`, kind: "ทีม" })),
    ...players,
    ...CS_TEAMS.flatMap((t) => t.staff.flatMap((r) => r.people.map((p) => ({ title: p.name, sub: `${r.role} · ${t.short}`, href: `/thailand-national-team/${t.slug}#staff`, kind: "ทีมงาน" })))),
    ...coachPeople(CS_COACHES).map((c) => ({ title: c.name, sub: `หัวหน้าผู้ฝึกสอนชุดใหญ่ · ${c.stints.map((s) => s.c.period).join(", ")}${c.nameEn ? ` · ${c.nameEn}` : ""}`, href: coachHref(c.slug), kind: "โค้ช" })),
    ...news.map((a) => ({ title: a.title, sub: faNewsDate(a.date), href: `/thailand-national-team/news/${a.id}`, kind: "ข่าว" })),
  ];
}

// เว็บสมาคมฯ: หมวด · ทีมชาติ · ข่าว · เอกสาร · ทางไปเว็บอื่น
export async function faSearchItems(): Promise<SiteSearchItem[]> {
  const [teams, news, documents] = await Promise.all([faTeams(), faNewsList(), faDocuments()]);
  return [
    ...SECTIONS.map((s) => ({ title: s.th, sub: s.en, href: s.href, kind: "Page" })),
    ...teams.map((t) => ({ title: t.name, sub: `ฟุตบอลทีมชาติไทย · ${t.group}`, href: `/thailand-national-team/${t.slug}`, kind: "ทีมชาติ" })),
    { title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย", sub: "ฟุตบอลทีมชาติไทย · ตั้งแต่ พ.ศ. 2499", href: "/thailand-national-team/coaches", kind: "ทีมชาติ" },
    ...news.map((a) => ({ title: a.title, sub: faNewsDate(a.date), href: faArticleHref(a.id), kind: "News" })),
    ...documents.map((d) => ({ title: d.title, sub: d.type, href: d.href ?? "/documents", kind: "Document" })),
    { title: "ฝ่ายเทคนิค", sub: "Technical — หมวดงานพัฒนาฟุตบอลไทย", href: "/technical", kind: "Gateway" },
    { title: "ลีก-การแข่งขัน (ไทยลีก)", sub: "โปรแกรม ผลการแข่งขัน ตารางคะแนน — thaileague.co.th", href: THAI_LEAGUE_URL, kind: "Gateway" },
  ];
}
