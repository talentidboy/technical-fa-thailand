import { FaChrome, type SearchItem } from "@/components/fa-home/FaChrome";
import { FaFooter } from "@/components/fa-home/FaPage";
import { faArticleHref } from "@/lib/fa-articles";
import { SECTIONS, THAI_LEAGUE_URL, faNewsDate } from "@/lib/fa-home";
import { faDocuments, faMenu, faNewsList, faTeams } from "@/lib/fa-cms/store";

// เว็บสมาคมฯ (FA Thailand) — หน้าแรก / และทุกหมวด (ไฮไลต์ ข่าวสาร ชุดแข่งขัน ... ติดต่อ) ใช้หัวเว็บ + ท้ายเว็บชุดเดียวกัน · โทนมนแบบฝ่ายเทคนิค: พื้นครีมอุ่น การ์ดขาวมุมโค้ง กรมท่า + ทอง หัวข้อ Kanit ตัวตรง
// ฝ่ายเทคนิค (/technical และหมวดย่อย) อยู่นอกกลุ่มนี้ มีหัวเว็บของตัวเอง
// แถบเมนู ข่าว ทีมชาติ เอกสาร แก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin)
export default async function FaLayout({ children }: { children: React.ReactNode }) {
  const [nav, teams, news, documents] = await Promise.all([faMenu(), faTeams(), faNewsList(), faDocuments()]);
  // รายการที่ค้นหาได้จากปุ่มค้นหา (/ หรือ Ctrl+K)
  const search: SearchItem[] = [
    ...SECTIONS.map((s) => ({ title: s.th, sub: s.en, href: s.href, kind: "Page" })),
    ...teams.map((t) => ({ title: t.name, sub: `ฟุตบอลทีมชาติไทย · ${t.group}`, href: `/thailand-national-football-team/${t.slug}`, kind: "ทีมชาติ" })),
    { title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย", sub: "ฟุตบอลทีมชาติไทย · ตั้งแต่ พ.ศ. 2499", href: "/thailand-national-football-team/coaches", kind: "ทีมชาติ" },
    ...news.map((a) => ({ title: a.title, sub: faNewsDate(a.date), href: faArticleHref(a.id), kind: "News" })),
    ...documents.map((d) => ({ title: d.title, sub: d.type, href: d.href ?? "/documents", kind: "Document" })),
    { title: "ฝ่ายเทคนิค", sub: "Technical — หมวดงานพัฒนาฟุตบอลไทย", href: "/technical", kind: "Gateway" },
    { title: "ลีก-การแข่งขัน (ไทยลีก)", sub: "โปรแกรม ผลการแข่งขัน ตารางคะแนน — thaileague.co.th", href: THAI_LEAGUE_URL, kind: "Gateway" },
  ];

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#F6F4EE] text-[#0A2033]">
      <FaChrome search={search} nav={nav} teams={teams.map((t) => ({ slug: t.slug, short: t.short, group: t.group }))} />
      <main className="flex-1">{children}</main>
      <FaFooter />
    </div>
  );
}
