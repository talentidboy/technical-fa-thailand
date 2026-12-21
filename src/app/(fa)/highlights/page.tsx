import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Rv, StackCards } from "@/components/fa-home/FaMotion";
import { NewsCard, h, type NewsCardItem } from "@/components/fa-home/ui";
import { faMeta, faNewsDate, section } from "@/lib/fa-home";
import { faArticleHref } from "@/lib/fa-articles";
import { faHighlights, faNewsList } from "@/lib/fa-cms/store";
import { BrandLogo } from "@/components/brand/BrandLogo";
import Image from "next/image";

export const metadata = faMeta({ title: section("highlights").th, description: section("highlights").desc, path: "/highlights" });
export const revalidate = 300;

// ไฮไลต์: เรื่องเด่นของสมาคมฯ เป็นการ์ดซ้อน (ใบก่อนหน้าย่อลงเมื่อใบถัดไปเลื่อนขึ้นมาทับ) + ประเด็นล่าสุด
// เรื่องเด่น = ข่าวที่ปักไว้ในหลังบ้าน (สูงสุด 3) · ปักไม่ครบ ช่องที่เหลือสุ่มจากข่าวอื่น
export default async function HighlightsPage() {
  const [featured, all] = await Promise.all([faHighlights(), faNewsList()]);
  const latest: NewsCardItem[] = [
    ...all.map((n) => ({ key: n.id, ts: new Date(`${n.date}T12:00:00+07:00`).getTime(), title: n.title, date: faNewsDate(n.date), image: n.thumb, href: faArticleHref(n.id), external: false, tag: n.tag ?? null })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 6);
  return (
    <PageShell>
      <PageHead id="highlights" image={faCover("n6rQh")} />
      <section className={`${WRAP} pt-16 sm:pt-24`}>
        <SectionTitle kicker="Featured Stories" title="เรื่องเด่นของสมาคมฯ" className="mb-12" />
        <StackCards>
          {featured.map((n, k) => (
            <Link
              key={n.id}
              href={faArticleHref(n.id)}
              className={`group grid overflow-hidden rounded-[2rem] text-white shadow-[0_30px_60px_-30px_rgb(4_22_39/0.6)] lg:min-h-[30rem] lg:grid-cols-2 ${["bg-[#0C3A5D]", "bg-[#041627]", "bg-[#13507F]"][k % 3]}`}
            >
              <span className="relative block aspect-16/10 overflow-hidden lg:aspect-auto">
                {n.thumb || n.cover ? (
                  <Image src={(n.thumb ?? n.cover?.src)!} alt="" fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <BrandLogo tone="white" className="h-1/3 opacity-50" />
                  </span>
                )}
              </span>
              <span className="flex flex-col justify-between gap-8 p-7 sm:p-10 lg:p-12">
                <span className={`${h} text-7xl font-bold leading-none text-white/15`}>{String(k + 1).padStart(2, "0")}</span>
                <span>
                  <span className="text-sm text-[#E3C46B]">{faNewsDate(n.date)}</span>
                  <span className={`${h} mt-3 block text-2xl font-bold leading-snug sm:text-[2rem]`}>{n.title}</span>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#E3C46B]">
                    อ่านเรื่องนี้ <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                </span>
              </span>
            </Link>
          ))}
        </StackCards>
      </section>
      <section className={`${WRAP} pt-24 sm:pt-32`}>
        <SectionTitle kicker="News Highlight" title="ประเด็นล่าสุด" href="/news" more="ข่าวทั้งหมด" className="mb-10" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {latest.map((n, i) => (
            <li key={n.key}>
              <Rv v="clip" delay={(i % 3) * 100} className="h-full">
                <NewsCard n={n} />
              </Rv>
            </li>
          ))}
        </ul>
      </section>
      <PageNav id="highlights" />
    </PageShell>
  );
}
