import { FaChrome, type SearchItem } from "@/components/fa-home/FaChrome";
import { FaFooter } from "@/components/fa-home/FaPage";
import { publicDb } from "@/lib/cached-db";
import { newsDate } from "@/lib/news";
import { DIRECTORY, DOCUMENTS, SECTIONS, THAI_LEAGUE_URL } from "@/lib/fa-home";

// เว็บสมาคมฯ (FA Thailand) — หน้าแรก / และทุกหมวด (ไฮไลต์ ข่าวสาร การแข่งขัน ... ติดต่อ) ใช้หัวเว็บ + ท้ายเว็บชุดเดียวกัน · พื้นครีมอุ่น ตัวอักษรหมึกเกือบดำ สีเน้นแดงอิฐ
// ฝ่ายเทคนิค (/technical และหมวดย่อย) อยู่นอกกลุ่มนี้ มีหัวเว็บของตัวเอง
export default async function FaLayout({ children }: { children: React.ReactNode }) {
  const news = await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 30, select: { id: true, title: true, createdAt: true } });
  const latest = news[0] ? { title: news[0].title, href: `/news/${news[0].id}` } : null;

  // รายการที่ค้นหาได้จากปุ่มค้นหา (/ หรือ Ctrl+K)
  const search: SearchItem[] = [
    ...SECTIONS.map((s) => ({ title: s.th, sub: s.en, href: s.href, kind: "Page" })),
    ...news.map((n) => ({ title: n.title, sub: newsDate(n.createdAt), href: `/news/${n.id}`, kind: "News" })),
    ...DIRECTORY.flatMap((t) => t.rows.map((r) => ({ title: r.title, sub: r.sub, href: r.href ?? `/competitions?tab=${t.key}`, kind: t.label.split(" · ")[0] }))),
    ...DOCUMENTS.map((d) => ({ title: d.title, sub: d.type, href: d.href ?? "/documents", kind: "Document" })),
    { title: "ฝ่ายเทคนิค", sub: "Technical — หมวดงานพัฒนาฟุตบอลไทย", href: "/technical", kind: "Gateway" },
    { title: "ไทยลีก", sub: "thaileague.co.th", href: THAI_LEAGUE_URL, kind: "Gateway" },
  ];

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#F2EDE4] text-[#17130E]">
      <FaChrome search={search} announcement={latest} />
      <main className="flex-1">{children}</main>
      <FaFooter />
    </div>
  );
}
