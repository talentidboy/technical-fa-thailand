import { FaChrome, type SearchItem } from "@/components/fa-home/FaChrome";
import { FaFooter } from "@/components/fa-home/FaPage";
import { publicDb } from "@/lib/cached-db";
import { newsDate } from "@/lib/news";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";
import { CS_TEAMS } from "@/lib/changsuek";
import { DOCUMENTS, SECTIONS, THAI_LEAGUE_URL, faNewsDate } from "@/lib/fa-home";

// เว็บสมาคมฯ (FA Thailand) — หน้าแรก / และทุกหมวด (ไฮไลต์ ข่าวสาร ชุดแข่งขัน ... ติดต่อ) ใช้หัวเว็บ + ท้ายเว็บชุดเดียวกัน · โทนมนแบบฝ่ายเทคนิค: พื้นครีมอุ่น การ์ดขาวมุมโค้ง กรมท่า + ทอง หัวข้อ Kanit ตัวตรง
// ฝ่ายเทคนิค (/technical และหมวดย่อย) อยู่นอกกลุ่มนี้ มีหัวเว็บของตัวเอง
export default async function FaLayout({ children }: { children: React.ReactNode }) {
  const news = await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 30, select: { id: true, title: true, createdAt: true } });

  // รายการที่ค้นหาได้จากปุ่มค้นหา (/ หรือ Ctrl+K)
  const search: SearchItem[] = [
    ...SECTIONS.map((s) => ({ title: s.th, sub: s.en, href: s.href, kind: "Page" })),
    ...news.map((n) => ({ title: n.title, sub: newsDate(n.createdAt), href: `/news/${n.id}`, kind: "News" })),
    ...CS_TEAMS.map((t) => ({ title: t.name, sub: `ช้างศึก · ${t.group}`, href: `/chang-suek/${t.slug}`, kind: "ทีมชาติ" })),
    { title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย", sub: "ช้างศึก · ตั้งแต่ พ.ศ. 2499", href: "/chang-suek/coaches", kind: "ทีมชาติ" },
    ...FA_ARTICLES.map((a) => ({ title: a.title, sub: faNewsDate(a.date), href: faArticleHref(a.id), kind: "News" })),
    ...DOCUMENTS.map((d) => ({ title: d.title, sub: d.type, href: d.href ?? "/documents", kind: "Document" })),
    { title: "ฝ่ายเทคนิค", sub: "Technical — หมวดงานพัฒนาฟุตบอลไทย", href: "/technical", kind: "Gateway" },
    { title: "ลีก-การแข่งขัน (ไทยลีก)", sub: "โปรแกรม ผลการแข่งขัน ตารางคะแนน — thaileague.co.th", href: THAI_LEAGUE_URL, kind: "Gateway" },
  ];

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#F6F4EE] text-[#0A2033]">
      <FaChrome search={search} />
      <main className="flex-1">{children}</main>
      <FaFooter />
    </div>
  );
}
