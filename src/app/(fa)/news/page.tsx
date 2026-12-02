import { prisma } from "@/lib/prisma";
import { toNewsItem } from "@/lib/news";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { NewsHub } from "@/components/fa-home/Sections";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("news").th, description: "ข่าว กิจกรรม และประกาศล่าสุดของสมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์", path: "/news" });

// ศูนย์รวมข่าวสาร (เว็บสมาคมฯ) — ข่าวทั้งหมด กรองตามหมวดได้ (หมวด = แท็กของข่าวในระบบจัดการข่าว)
export default async function NewsIndexPage() {
  const news = (await prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 60 })).map(toNewsItem);
  return (
    <>
      <PageHead id="news" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <NewsHub items={news} />
      </div>
      <PageNav id="news" />
    </>
  );
}
