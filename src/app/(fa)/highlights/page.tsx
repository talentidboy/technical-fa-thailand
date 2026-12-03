import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { CARD, CARD_HOVER, Eyebrow, NewsCard, h, type NewsCardItem } from "@/components/fa-home/ui";
import { publicDb } from "@/lib/cached-db";
import { newsDate } from "@/lib/news";
import { FA_FEATURED, faMeta, faNewsDate, section } from "@/lib/fa-home";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";

export const metadata = faMeta({ title: section("highlights").th, description: section("highlights").desc, path: "/highlights" });
export const revalidate = 300;

// ไฮไลต์: ข่าวเด่นจากเว็บไซต์ทางการ fathailand.org (ภาพใหญ่) + ประเด็นล่าสุด (ข่าวในระบบ + ข่าวจาก fathailand.org)
export default async function HighlightsPage() {
  const own = await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, tag: true, imageUrl: true, createdAt: true } });
  const latest: NewsCardItem[] = [
    ...own.map((a) => ({ key: `n${a.id}`, ts: a.createdAt.getTime(), title: a.title, date: newsDate(a.createdAt), image: a.imageUrl, href: `/news/${a.id}`, external: false, tag: a.tag })),
    ...FA_ARTICLES.map((n) => ({ key: n.id, ts: new Date(`${n.date}T12:00:00+07:00`).getTime(), title: n.title, date: faNewsDate(n.date), image: n.thumb, href: faArticleHref(n.id), external: false })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 6);
  const [lead, ...side] = FA_FEATURED;
  return (
    <>
      <PageHead id="highlights" />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 lg:grid-rows-2">
          <Reveal className="lg:col-span-2 lg:row-span-2">
            <Link href={lead.href} className="group relative isolate flex h-full min-h-96 flex-col justify-end overflow-hidden rounded-3xl bg-[#0C3A5D] p-6 text-white shadow-[0_30px_60px_-36px_rgb(8_41_65/0.8)] sm:min-h-[30rem] sm:p-9">
              <Image src={lead.image} alt="" fill priority sizes="(min-width: 1024px) 52rem, 100vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#082941] via-[#082941]/55 to-transparent" />
              <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/80">
                <span className="rounded-full bg-[#9B8740] px-3 py-1 font-semibold text-[#051A2B]">ข่าวเด่น</span>
                {faNewsDate(lead.date)}
              </p>
              <h2 className={`${h} mt-3 max-w-2xl text-2xl font-semibold leading-snug sm:text-[2.1rem]`}>{lead.title}</h2>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#CDBB7E]">
                อ่านข่าว <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </Reveal>
          {side.map((n, i) => (
            <Reveal key={n.id} delay={(i + 1) * 80}>
              <Link href={n.href} className={`group flex h-full flex-col overflow-hidden ${CARD} ${CARD_HOVER}`}>
                <div className="relative aspect-video overflow-hidden bg-[#0C3A5D] lg:aspect-auto lg:flex-1">
                  <Image src={n.image} alt="" fill sizes="(min-width: 1024px) 26rem, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-slate-500">{faNewsDate(n.date)}</p>
                  <p className={`${h} mt-1 line-clamp-2 font-medium leading-snug text-[#0A2033] group-hover:text-[#0C3A5D]`}>{n.title}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-16">
          <Eyebrow>News Highlight</Eyebrow>
          <h2 className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}>ประเด็นล่าสุด</h2>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {latest.map((n, i) => (
            <Reveal key={n.key} delay={(i % 3) * 80} className="h-full">
              <NewsCard n={n} />
            </Reveal>
          ))}
        </div>
      </div>
      <PageNav id="highlights" />
    </>
  );
}
