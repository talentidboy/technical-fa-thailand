import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Rv } from "@/components/fa-home/FaMotion";
import { NewsHub } from "@/components/fa-home/Sections";
import { NewsLead, type NewsCardItem } from "@/components/fa-home/ui";
import { faMeta, faNewsDate, section } from "@/lib/fa-home";
import { faArticleHref } from "@/lib/fa-articles";
import { faNewsList } from "@/lib/fa-cms/store";

export const metadata = faMeta({ title: section("news").th, description: "ข่าว กิจกรรม และประกาศล่าสุดของสมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์", path: "/news" });

// ศูนย์รวมข่าวสาร — ข่าวในระบบ + ข่าวทางการของสมาคมฯ (อ่านในเว็บเรา) เรียงตามวันที่
// หัวหน้าเป็นภาพจริง · ข่าวล่าสุดภาพใหญ่ · ที่เหลือกรองตามหมวดได้ (การ์ดเปิดม่านขึ้น + เอียงตามเมาส์)
export const revalidate = 300;

export default async function NewsIndexPage() {
  const items: NewsCardItem[] = [
    ...(await faNewsList()).map((n) => ({ key: n.id, ts: new Date(`${n.date}T12:00:00+07:00`).getTime(), title: n.title, date: faNewsDate(n.date), image: n.thumb, href: faArticleHref(n.id), external: false, tag: n.tag ?? null })),
  ].sort((a, b) => b.ts - a.ts);
  const [lead, ...rest] = items;
  return (
    <PageShell>
      <PageHead id="news" image={faCover("BGkt3")}>
        <p className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-white/10 px-4 py-1.5 backdrop-blur">{items.length} ข่าว</span>
          {lead && <span className="rounded-full bg-white/10 px-4 py-1.5 backdrop-blur">อัปเดตล่าสุด {lead.date}</span>}
        </p>
      </PageHead>
      {lead && (
        <section className={`${WRAP} pt-16 sm:pt-24`}>
          <Rv v="clip">
            <NewsLead n={lead} />
          </Rv>
        </section>
      )}
      <section className={`${WRAP} pt-20 sm:pt-28`}>
        <SectionTitle kicker="All News" title="ข่าวทั้งหมด" className="mb-10" />
        <NewsHub items={rest} />
      </section>
      <PageNav id="news" />
    </PageShell>
  );
}
