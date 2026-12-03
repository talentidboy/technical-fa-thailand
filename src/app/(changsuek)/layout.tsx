import { CsChrome, type CsSearchItem, type CsTick } from "@/components/changsuek/CsChrome";
import { CsFooter } from "@/components/changsuek/CsFooter";
import { headCoach } from "@/components/changsuek/CsUi";
import { CS_COACHES, CS_TEAMS } from "@/lib/changsuek";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { faNewsDate } from "@/lib/fa-home";

// "ช้างศึก" (ทุกหน้าใต้ /chang-suek) — เว็บย่อยของทีมชาติไทย มีหัวเว็บ/ท้ายเว็บของตัวเอง (โทนมืดแบบเว็บสโมสร)
// แยกจากเว็บสมาคมฯ (กลุ่ม (fa)) — มีปุ่ม "FA Thailand" กลับเว็บสมาคมฯ ทั้งหัวเว็บและท้ายเว็บ
export default function ChangsuekLayout({ children }: { children: React.ReactNode }) {
  const teams = CS_TEAMS.map((t) => ({ slug: t.slug, short: t.short, name: t.name, group: t.group, coach: headCoach(t)?.name ?? null, players: t.players.length }));

  // แถบผลล่าสุด: ทุกทีม เรียงจากล่าสุด
  const ticker: CsTick[] = CS_TEAMS.flatMap((t) => t.fixtures.filter((f) => f.score).map((f) => ({ f, team: t.short })))
    .sort((a, b) => (b.f.date ?? "").localeCompare(a.f.date ?? ""))
    .slice(0, 14)
    .map(({ f, team }) => ({ team, home: f.home, away: f.away, score: f.score!.split(" (")[0], result: f.result }));

  // ค้นหา: หน้า · ทีม · นักเตะ (ชุดล่าสุด + เคยติดทีมปี 2025–26) · โค้ช · ข่าวทีมชาติ
  const seen = new Set<string>();
  const players: CsSearchItem[] = [];
  for (const t of CS_TEAMS) {
    for (const p of t.players) {
      const k = `${p.name}|${t.slug}`;
      if (seen.has(k)) continue;
      seen.add(k);
      players.push({ title: p.name, sub: [t.short, p.club].filter(Boolean).join(" · "), href: `/chang-suek/${t.slug}#squad`, kind: "นักเตะ" });
    }
  }
  for (const t of CS_TEAMS)
    for (const c of [...(t.callups ?? [])].reverse())
      for (const p of c.players) {
        const k = `${p.name}|${t.slug}`;
        if (seen.has(k)) continue;
        seen.add(k);
        players.push({ title: p.name, sub: `${t.short} · ${c.title}`, href: `/chang-suek/${t.slug}#callups`, kind: "นักเตะ" });
      }
  const search: CsSearchItem[] = [
    ...[
      ["/chang-suek", "ช้างศึก — หน้าหลัก"],
      ["/chang-suek/matches", "โปรแกรมและผลการแข่งขัน"],
      ["/chang-suek/news", "ข่าวช้างศึก"],
      ["/chang-suek/stats", "สถิติการเรียกตัว"],
      ["/chang-suek/coaches", "ทำเนียบหัวหน้าผู้ฝึกสอน"],
    ].map(([href, title]) => ({ title, sub: "หน้า", href, kind: "หน้า" })),
    ...CS_TEAMS.map((t) => ({ title: t.name, sub: `${t.short} · ${t.group}`, href: `/chang-suek/${t.slug}`, kind: "ทีม" })),
    ...players,
    ...CS_TEAMS.flatMap((t) => t.staff.flatMap((r) => r.people.map((p) => ({ title: p.name, sub: `${r.role} · ${t.short}`, href: `/chang-suek/${t.slug}#staff`, kind: "ทีมงาน" })))),
    ...CS_COACHES.map((c) => ({ title: c.name, sub: `หัวหน้าผู้ฝึกสอนชุดใหญ่ · ${c.period}${c.nameEn ? ` · ${c.nameEn}` : ""}`, href: "/chang-suek/coaches", kind: "โค้ช" })),
    ...FA_ARTICLES.filter((a) => a.tag).map((a) => ({ title: a.title, sub: faNewsDate(a.date), href: `/chang-suek/news/${a.id}`, kind: "ข่าว" })),
  ];

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#050E1A] text-white">
      <CsChrome teams={teams} ticker={ticker} search={search} />
      <main className="flex-1">{children}</main>
      <CsFooter />
    </div>
  );
}
