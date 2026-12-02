import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { isFacebookUrl } from "@/lib/news/facebook";
import { newsDate, parseNewsContent, toNewsItem } from "@/lib/news";
import { pageMeta } from "@/lib/seo";
import { display } from "@/components/typefaces/display";
import { NewsHeader, NewsFooter } from "@/components/news/NewsChrome";
import { StoryCard } from "@/components/news/NewsCards";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const a = id ? await prisma.announcement.findUnique({ where: { id }, select: { id: true, title: true, excerpt: true, imageUrl: true } }) : null;
  if (!a) return { title: "ไม่พบข่าว" };
  return pageMeta({ title: a.title, description: a.excerpt, path: `/news/${a.id}`, image: a.imageUrl });
}

// หน้าอ่านข่าว: หัวข่าวบนแถบกรมท่า → ภาพปกวางคร่อมแถบ → เนื้อข่าวคอลัมน์อ่านง่าย (ย่อหน้า / รายการลำดับ / แฮชแท็กเป็นป้าย) → โพสต์ต้นฉบับ + คัดลอกลิงก์ → ข่าวอื่นๆ
// ไม่แสดงอีเมลผู้โพสต์ (เดิมขึ้น "โดย <อีเมลเจ้าหน้าที่>" ให้คนทั่วไปเห็น) · ลิงก์ Facebook เป็นปุ่มไปโพสต์ต้นฉบับ (เดิมฝังโพสต์ ซึ่งลิงก์ share/ ฝังไม่ได้ ขึ้นกล่องว่าง)
export default async function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id) ?? 0;
  const [announcement, others] = await Promise.all([
    prisma.announcement.findUnique({ where: { id } }),
    prisma.announcement.findMany({ where: { id: { not: id } }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  if (!announcement) notFound();

  const { blocks, hashtags } = parseNewsContent(announcement.content || announcement.excerpt, announcement.title);
  const hasImage = !!announcement.imageUrl;
  const fbLink = announcement.linkUrl && isFacebookUrl(announcement.linkUrl);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f4f0] text-slate-900">
      <NewsHeader />

      {/* หัวข่าว */}
      <section className="relative isolate overflow-hidden bg-[#04223a] text-white">
        <div className="absolute -right-40 -top-40 -z-10 h-[30rem] w-[30rem] rounded-full bg-amber-400/10 blur-3xl" />
        <div className={`mx-auto max-w-4xl px-4 pt-8 sm:px-6 sm:pt-12 ${hasImage ? "pb-36 sm:pb-52" : "pb-12 sm:pb-16"}`}>
          <Link href="/news" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-white/60 transition-colors hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            ข่าวประกาศทั้งหมด
          </Link>
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/70">
            {announcement.tag && <span className="rounded-full bg-amber-400 px-3 py-0.5 text-xs font-semibold text-[#073c5e]">{announcement.tag}</span>}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-amber-300" />
              {newsDate(announcement.createdAt)}
            </span>
            <span className="text-white/40">·</span>
            <span>ฝ่ายเทคนิค สมาคมฯ</span>
          </p>
          <h1 className={`${display.className} mt-4 text-3xl font-semibold leading-tight sm:text-5xl sm:leading-tight`}>{announcement.title}</h1>
        </div>
      </section>

      {/* ภาพปก — วางคร่อมแถบหัวข่าว */}
      {hasImage && (
        <div className="mx-auto -mt-28 w-full max-w-5xl px-4 sm:-mt-40 sm:px-6">
          <div className="relative aspect-16/9 overflow-hidden rounded-3xl bg-slate-200 shadow-[0_40px_80px_-40px_rgb(4_34_58/0.7)] ring-1 ring-black/5">
            <Image src={announcement.imageUrl!} alt={announcement.title} fill priority sizes="(min-width: 1024px) 64rem, 100vw" className="object-cover" />
          </div>
        </div>
      )}

      {/* เนื้อข่าว */}
      <article className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-6 text-[1.0625rem] leading-[1.9] text-slate-700">
          {blocks.map((b, i) =>
            b.kind === "p" ? (
              <p key={i} className={i === 0 ? "text-lg font-medium leading-[1.85] text-slate-900 sm:text-xl" : undefined}>
                {b.lines.map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            ) : (
              <ol key={i} start={b.start} className={`rounded-2xl bg-white p-5 text-[0.95rem] leading-relaxed ring-1 ring-slate-200 sm:p-6 ${b.items.length > 8 ? "sm:columns-2 sm:gap-8" : ""}`}>
                {b.items.map((item, j) => (
                  <li key={j} className="flex break-inside-avoid gap-3 py-1">
                    <span className={`${display.className} w-7 flex-none text-right font-semibold tabular-nums text-amber-600`}>{b.start + j}</span>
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
              <li key={t} className="rounded-full bg-[#073c5e]/[0.06] px-3 py-1 text-xs font-semibold text-[#073c5e]">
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
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#073c5e] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0a4a73]"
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
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          />
        </div>
      </article>

      {/* ข่าวอื่นๆ */}
      {others.length > 0 && (
        <section className="border-t border-slate-200 bg-white px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className={`${display.className} text-3xl font-semibold text-[#073c5e] sm:text-4xl`}>ข่าวอื่นๆ</h2>
              <Link href="/news" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#073c5e] hover:underline">
                ดูข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((o) => (
                <StoryCard key={o.id} item={toNewsItem(o)} sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" />
              ))}
            </div>
          </div>
        </section>
      )}

      <NewsFooter />
    </div>
  );
}
