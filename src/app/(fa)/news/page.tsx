import { prisma } from "@/lib/prisma";
import { newsDate } from "@/lib/news";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { NewsHub } from "@/components/fa-home/Sections";
import type { NewsCardItem } from "@/components/fa-home/ui";
import { faMeta, faNewsDate, section } from "@/lib/fa-home";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";

export const metadata = faMeta({ title: section("news").th, description: "ข่าว กิจกรรม และประกาศล่าสุดของสมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์", path: "/news" });

// ศูนย์รวมข่าวสาร (เว็บสมาคมฯ) — ข่าวในระบบ + ข่าวฉบับเต็มที่ดึงมาจาก fathailand.org (อ่านในเว็บเรา) เรียงตามวันที่ · กรองตามหมวดได้ (หมวด = แท็กของข่าวในระบบ)
export default async function NewsIndexPage() {
  const own = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 60, select: { id: true, title: true, tag: true, imageUrl: true, createdAt: true } });
  const items: NewsCardItem[] = [
    ...own.map((a) => ({ key: `n${a.id}`, ts: a.createdAt.getTime(), title: a.title, date: newsDate(a.createdAt), image: a.imageUrl, href: `/news/${a.id}`, external: false, tag: a.tag })),
    ...FA_ARTICLES.map((n) => ({ key: n.id, ts: new Date(`${n.date}T12:00:00+07:00`).getTime(), title: n.title, date: faNewsDate(n.date), image: `/fa-content/news/${n.id}.webp`, href: faArticleHref(n.id), external: false })),
  ]
    .sort((a, b) => b.ts - a.ts);
  return (
    <>
      <PageHead id="news" />
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14">
        <NewsHub items={items} />
      </div>
      <PageNav id="news" />
    </>
  );
}
