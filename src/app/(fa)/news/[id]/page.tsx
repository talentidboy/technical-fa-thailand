import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { isFacebookUrl } from "@/lib/news/facebook";
import { newsDate, parseNewsContent, toNewsItem } from "@/lib/news";
import { faMeta } from "@/lib/fa-home";
import { faArticle, faArticleHref, type FaBlock } from "@/lib/fa-articles";
import { FaArticleView } from "@/components/fa-home/FaArticleView";
import { ArticleHero, PageShell, SectionTitle, WRAP, readMinutes } from "@/components/fa-home/FaPage";
import { Rv } from "@/components/fa-home/FaMotion";
import { NewsCard } from "@/components/fa-home/ui";
import { display } from "@/components/typefaces/federation";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const fa = faArticle(raw);
  if (fa) {
    const lead = fa.blocks.find((b): b is Extract<FaBlock, { p: string }> => "p" in b)?.p ?? fa.title;
    return faMeta({ title: fa.title, description: lead.slice(0, 160), path: faArticleHref(fa.id), image: fa.cover?.src });
  }
  const id = parseId(raw);
  const a = id ? await prisma.announcement.findUnique({ where: { id }, select: { id: true, title: true, excerpt: true, imageUrl: true } }) : null;
  if (!a) return { title: "ไม่พบข่าว" };
  return faMeta({ title: a.title, description: a.excerpt, path: `/news/${a.id}`, image: a.imageUrl });
}

// หน้าอ่านข่าว (เว็บสมาคมฯ): ภาพปกเต็มกว้างแบบหน้าอ่านข่าวช้างศึก (ArticleHero) → เนื้อข่าวคอลัมน์อ่านง่าย (ย่อหน้า / รายการลำดับ / แฮชแท็กเป็นป้าย) → โพสต์ต้นฉบับ + คัดลอกลิงก์ → ข่าวอื่นๆ
// ไม่แสดงอีเมลผู้โพสต์ (เดิมขึ้น "โดย <อีเมลเจ้าหน้าที่>" ให้คนทั่วไปเห็น) · ลิงก์ Facebook เป็นปุ่มไปโพสต์ต้นฉบับ (เดิมฝังโพสต์ ซึ่งลิงก์ share/ ฝังไม่ได้ ขึ้นกล่องว่าง)
export default async function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  // ข่าวที่ดึงมาจาก fathailand.org (ที่อยู่ /news/fa-<id>) — อ่านฉบับเต็มในเว็บเรา
  const fa = faArticle(raw);
  if (fa) return <FaArticleView a={fa} />;
  const id = parseId(raw) ?? 0;
  const [announcement, others] = await Promise.all([
    prisma.announcement.findUnique({ where: { id } }),
    prisma.announcement.findMany({ where: { id: { not: id } }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  if (!announcement) notFound();

  const { blocks, hashtags } = parseNewsContent(announcement.content || announcement.excerpt, announcement.title);
  const fbLink = announcement.linkUrl && isFacebookUrl(announcement.linkUrl);

  const text = blocks.map((x) => (x.kind === "p" ? x.lines.join("") : x.items.join(""))).join("");

  return (
    <PageShell>
      <ArticleHero title={announcement.title} date={newsDate(announcement.createdAt)} tag={announcement.tag ?? "ข่าวประกาศ"} image={announcement.imageUrl} minutes={readMinutes(text)} />

      {/* เนื้อข่าว */}
      <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="space-y-6 text-[1.0625rem] leading-[1.9] text-slate-700">
          {blocks.map((b, i) =>
            b.kind === "p" ? (
              <p key={i} className={i === 0 ? "border-l-4 border-[#E3C46B] pl-5 text-lg font-medium leading-[1.85] text-[#041627] sm:text-xl" : undefined}>
                {b.lines.map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            ) : (
              <ol key={i} start={b.start} className={`rounded-[1.5rem] bg-white p-5 text-[0.95rem] leading-relaxed ring-1 ring-[#041627]/5 sm:p-6 ${b.items.length > 8 ? "sm:columns-2 sm:gap-8" : ""}`}>
                {b.items.map((item, j) => (
                  <li key={j} className="flex break-inside-avoid gap-3 py-1">
                    <span className={`${display.className} w-7 flex-none text-right font-semibold tabular-nums text-[#7D6B2C]`}>{b.start + j}</span>
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ol>
            ),
          )}
        </div>

        {hashtags.length > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2">
            {hashtags.map((t) => (
              <li key={t} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0C3A5D] ring-1 ring-black/5">
                {t}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-10 flex flex-col gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:items-center sm:justify-between">
          {announcement.linkUrl ? (
            <a
              href={announcement.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#E3C46B] px-5 text-sm font-bold text-[#041627] transition-colors hover:bg-[#041627] hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              {fbLink ? "ดูโพสต์ต้นฉบับบน Facebook" : "ดูลิงก์เพิ่มเติม"}
            </a>
          ) : (
            <span />
          )}
          <CopyLinkButton
            path={`/news/${announcement.id}`}
            label="คัดลอกลิงก์ข่าว"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#041627] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0C3A5D]"
          />
        </div>
      </article>

      {/* ข่าวอื่นๆ */}
      {others.length > 0 && (
        <section className={`${WRAP} pb-36 pt-8`}>
          <SectionTitle kicker="More News" title="ข่าวอื่นๆ" href="/news" more="ข่าวทั้งหมด" className="mb-10" />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map(toNewsItem).map((n, i) => (
              <li key={n.id}>
                <Rv v="clip" delay={i * 100} className="h-full">
                  <NewsCard n={{ key: String(n.id), title: n.title, date: n.date, image: n.imageUrl, href: `/news/${n.id}`, external: false }} />
                </Rv>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageShell>
  );
}
