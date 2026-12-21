import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageHead, PageNav, PageShell, WRAP, faCover } from "@/components/fa-home/FaPage";
import { NewsArchive, type NewsListItem } from "@/components/fa-home/NewsIndex";
import { display } from "@/components/typefaces/federation";
import { NEWS_CAT_LABEL, faMeta, faNewsDate, newsCatOf, section } from "@/lib/fa-home";
import { faArticleHref } from "@/lib/fa-articles";
import { faNewsList } from "@/lib/fa-cms/store";

export const metadata = faMeta({ title: section("news").th, description: "ข่าว กิจกรรม และประกาศล่าสุดของสมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์", path: "/news" });

// ศูนย์รวมข่าวสาร — ข่าวทั้งหมดจากหลังบ้าน (/fa-admin/news) เรียงตามวันที่ ใหม่สุดก่อน
// หัวหน้าเป็นภาพจริงเต็มกว้างแบบหน้าอื่นของเว็บ · ข่าวล่าสุด = ภาพใหญ่คู่หัวข่าว (ไม่มีตัวหนังสือทับภาพ)
// · หัวหน้าแบบเตี้ย (compact) ให้ข่าวล่าสุดขึ้นในจอแรก · ที่เหลือเป็นตาราง กรองได้ตามหมวดของหลังบ้าน (NewsArchive)
export const revalidate = 300;

const h = display.className;

type Item = NewsListItem & { cover: string | null };

export default async function NewsIndexPage() {
  // วันที่ข่าวเป็น YYYY-MM-DD → เรียงแบบข้อความได้เลย (ใหม่สุดก่อน)
  const items: Item[] = [...(await faNewsList())]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((n) => {
      const date = faNewsDate(n.date);
      return {
        key: n.id,
        title: n.title,
        date,
        image: n.thumb,
        cover: n.cover?.src ?? n.thumb,
        href: faArticleHref(n.id),
        cat: newsCatOf(n.tag),
      };
    });
  const [lead, ...rest] = items;

  return (
    <PageShell>
      <PageHead id="news" image={faCover("BGkt3")} compact>
        <p className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-white/10 px-4 py-1.5 backdrop-blur">{items.length} ข่าว</span>
          {lead && <span className="rounded-full bg-white/10 px-4 py-1.5 backdrop-blur">อัปเดตล่าสุด {lead.date}</span>}
        </p>
      </PageHead>

      {lead && (
        <section aria-label="ข่าวล่าสุด" className={`${WRAP} pt-14 sm:pt-20`}>
          <LeadStory n={lead} />
        </section>
      )}

      {rest.length > 0 && (
        <section className={`${WRAP} pt-20 sm:pt-24`}>
          <NewsArchive items={rest.map((n) => ({ key: n.key, title: n.title, date: n.date, image: n.image, href: n.href, cat: n.cat }))} />
        </section>
      )}
      <PageNav id="news" />
    </PageShell>
  );
}

// ข่าวล่าสุด: ภาพใหญ่ด้านซ้าย (สีเต็ม ไม่มีอะไรทับ) · หมวด วันที่ หัวข่าว ปุ่มอ่านข่าว ด้านขวา (มือถือ: ภาพบน ข้อความล่าง)
function LeadStory({ n }: { n: Item }) {
  return (
    <Link href={n.href} className="group grid items-center gap-7 lg:grid-cols-12 lg:gap-12">
      <span className="relative block aspect-16/10 overflow-hidden rounded-[1.75rem] bg-[#0C3A5D] lg:col-span-7">
        {n.cover && <Image src={n.cover} alt="" fill priority sizes="(min-width: 1024px) 46rem, 100vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]" />}
      </span>
      <span className="block lg:col-span-5">
        <span className="flex flex-wrap items-center gap-3 text-sm">
          <span className="rounded-full bg-[#041627] px-3 py-1 text-xs font-bold text-[#E3C46B]">ข่าวล่าสุด</span>
          <span className="font-semibold text-[#9B7F2E]">{NEWS_CAT_LABEL[n.cat]}</span>
          <span className="text-slate-500">{n.date}</span>
        </span>
        <span className={`${h} mt-4 block text-[1.6rem] font-bold leading-[1.3] text-[#041627] transition-colors group-hover:text-[#0C3A5D] sm:text-[2.1rem]`}>{n.title}</span>
        <span className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#041627] px-6 text-sm font-bold text-white transition-colors group-hover:bg-[#0C3A5D]">
          อ่านข่าว <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
}
