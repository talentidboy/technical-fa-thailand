import { CsChrome, type CsSearchItem } from "@/components/changsuek/CsChrome";
import { CsFooter } from "@/components/changsuek/CsFooter";
import { faNewsDate } from "@/lib/fa-home";
import { faCoaches, faNtNews, faNtUpdated, faTeams } from "@/lib/fa-cms/store";

// "ฟุตบอลทีมชาติไทย" (เดิมชื่อช้างศึก · ทุกหน้าใต้ /thailand-national-football-team) — เว็บย่อยของทีมชาติไทย มีหัวเว็บ/ท้ายเว็บของตัวเอง (โทนมืดแบบเว็บสโมสร)
// แยกจากเว็บสมาคมฯ (กลุ่ม (fa)) — มีปุ่ม "FA Thailand" กลับเว็บสมาคมฯ ทั้งหัวเว็บและท้ายเว็บ
// ทีม นักเตะ โค้ช ข่าว แก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin)
export default async function ChangsuekLayout({ children }: { children: React.ReactNode }) {
  const [CS_TEAMS, CS_COACHES, news, updated] = await Promise.all([faTeams(), faCoaches(), faNtNews(), faNtUpdated()]);
  // ค้นหา: หน้า · ทีม · นักเตะ (ชุดล่าสุด + เคยติดทีมปี 2025–26) · โค้ช · ข่าวทีมชาติ
  const seen = new Set<string>();
  const players: CsSearchItem[] = [];
  for (const t of CS_TEAMS) {
    for (const p of t.players) {
      const k = `${p.name}|${t.slug}`;
      if (seen.has(k)) continue;
      seen.add(k);
      players.push({ title: p.name, sub: [t.short, p.club].filter(Boolean).join(" · "), href: `/thailand-national-football-team/${t.slug}#squad`, kind: "นักเตะ" });
    }
  }
  for (const t of CS_TEAMS)
    for (const c of [...(t.callups ?? [])].reverse())
      for (const p of c.players) {
        const k = `${p.name}|${t.slug}`;
        if (seen.has(k)) continue;
        seen.add(k);
        players.push({ title: p.name, sub: `${t.short} · ${c.title}`, href: `/thailand-national-football-team/${t.slug}#callups`, kind: "นักเตะ" });
      }
  const search: CsSearchItem[] = [
    ...[
      ["/thailand-national-football-team", "ฟุตบอลทีมชาติไทย — หน้าหลัก"],
      ["/thailand-national-football-team/teams", "เลือกทีมชาติ"],
      ["/thailand-national-football-team/matches", "โปรแกรมและผลการแข่งขัน"],
      ["/thailand-national-football-team/news", "ข่าวฟุตบอลทีมชาติไทย"],
      ["/thailand-national-football-team/coaches", "ทำเนียบหัวหน้าผู้ฝึกสอน"],
    ].map(([href, title]) => ({ title, sub: "หน้า", href, kind: "หน้า" })),
    ...CS_TEAMS.map((t) => ({ title: t.name, sub: `${t.short} · ${t.group}`, href: `/thailand-national-football-team/${t.slug}`, kind: "ทีม" })),
    ...players,
    ...CS_TEAMS.flatMap((t) => t.staff.flatMap((r) => r.people.map((p) => ({ title: p.name, sub: `${r.role} · ${t.short}`, href: `/thailand-national-football-team/${t.slug}#staff`, kind: "ทีมงาน" })))),
    ...CS_COACHES.map((c) => ({ title: c.name, sub: `หัวหน้าผู้ฝึกสอนชุดใหญ่ · ${c.period}${c.nameEn ? ` · ${c.nameEn}` : ""}`, href: "/thailand-national-football-team/coaches", kind: "โค้ช" })),
    ...news.map((a) => ({ title: a.title, sub: faNewsDate(a.date), href: `/thailand-national-football-team/news/${a.id}`, kind: "ข่าว" })),
  ];

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#050E1A] text-white">
      <CsChrome teams={CS_TEAMS.map((t) => ({ slug: t.slug, short: t.short, group: t.group }))} search={search} />
      <main className="flex-1">{children}</main>
      <CsFooter teams={CS_TEAMS} updated={updated} />
    </div>
  );
}
