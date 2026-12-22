import Link from "next/link";
import { parseId } from "@/lib/route-id";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { areaOf, topicHref, topicsIn, type AreaKey } from "@/lib/data-centre/catalog";
import { DkcFooter, DkcHeader } from "@/components/data-centre/DkcChrome";
import s from "@/components/data-centre/dkc.module.css";
import { ArrowLeft, ArrowRight, Calendar } from "lucide-react";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const a = id ? await prisma.trainingArticle.findUnique({ where: { id }, select: { id: true, title: true, excerpt: true, coverImageUrl: true } }) : null;
  if (!a) return { title: "ไม่พบบทความ" };
  return pageMeta({ title: a.title, description: a.excerpt, path: `/training-centre/${a.id}`, image: a.coverImageUrl });
}

const delay = (sec: number) => ({ animationDelay: `${sec}s` });

// หน้าอ่านบทความของ Data Knowledge Center — ชื่อเรื่องเลื่อนขึ้น ภาพเปิดออก เส้นมิ้นต์ใต้แถบบนบอกระยะที่อ่าน
export default async function TrainingArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // ถามบทความนี้กับบทความล่าสุดพร้อมกัน (เดิมรอทีละคำสั่ง) — ดึงมา 6 แล้วตัดบทความนี้ออก ได้ 5 เรื่องเท่าเดิม
  const [article, recent] = await Promise.all([
    prisma.trainingArticle.findUnique({ where: { id: parseId(id) ?? 0 } }),
    prisma.trainingArticle.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  if (!article) notFound();
  const otherArticles = recent.filter((a) => a.id !== article.id).slice(0, 5);
  const date = article.createdAt.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Bangkok" });
  const area = areaOf(article.area);
  const topics = area ? topicsIn(area.key as AreaKey) : [];

  return (
    <div className={`${s.root} face-body min-h-screen overflow-x-clip bg-white text-dkc-ink`}>
      <DkcHeader
        actions={
          <Link href="/training-centre#articles" className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-dkc-ink/80 hover:bg-dkc-soft">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">บทความทั้งหมด</span>
          </Link>
        }
      />

      <article className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:pt-14">
        <header className="max-w-4xl">
          <p className={`${s.up} flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-dkc-ink/60`}>
            {area && (
              <span className="inline-flex items-center gap-2 rounded-full bg-dkc-ink px-3.5 py-1 font-semibold text-dkc-mint">
                <span className="face-display">{area.no}</span> {area.name}
              </span>
            )}
            {article.theme && <span>· {article.theme}</span>}
            {article.ageGroup && <span>· {article.ageGroup}</span>}
          </p>
          <h1 className="mt-6 text-4xl font-bold leading-[1.2] normal-case sm:text-5xl">
            <span className={s.line}>
              <span style={delay(0.1)}>{article.title}</span>
            </span>
          </h1>
          <p className={`${s.up} mt-5 inline-flex items-center gap-1.5 text-sm text-dkc-ink/60`} style={delay(0.35)}>
            <Calendar className="h-3.5 w-3.5" />
            {date}
          </p>
        </header>

        {article.coverImageUrl && (
          <div className={`${s.photo} ${s.now} relative mt-10 aspect-video rounded-[1.5rem] bg-dkc-soft`} style={delay(0.2)}>
            <Image src={article.coverImageUrl} alt={article.title} fill priority sizes="(min-width: 1152px) 68rem, 100vw" className="object-cover" />
          </div>
        )}

        <div className="grid grid-cols-1 gap-14 pt-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className={`${s.up} max-w-3xl`} style={delay(0.45)}>
            {(article.content || article.excerpt).split(/\n\s*\n/).map((paragraph, index) => (
              <p key={index} className={`whitespace-pre-line leading-relaxed ${index === 0 ? "border-l-4 border-dkc-mint pl-5 text-xl font-medium text-dkc-ink" : "mt-6 text-[1.05rem] text-dkc-ink/85"}`}>
                {paragraph}
              </p>
            ))}
          </div>

          <aside className="space-y-10">
            {topics.length > 0 && (
              <div>
                <h2 className="text-xl font-bold">เรียนต่อในหมวดนี้</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {topics.map((t) => (
                    <li key={t.slug}>
                      <Link href={topicHref(t.slug)} className={`${s.chip} inline-flex rounded-full border-2 border-dkc-ink/15 px-3.5 py-1 text-sm font-semibold`}>
                        {t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold">บทความอื่นๆ</h2>
              {otherArticles.length === 0 ? (
                <p className="pt-3 text-sm text-dkc-ink/50">ยังไม่มีบทความอื่น</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {otherArticles.map((item) => (
                    <li key={item.id}>
                      <Link href={`/training-centre/${item.id}`} className={`${s.story} group flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-dkc-soft`}>
                        <span className="relative h-14 w-14 flex-none overflow-hidden rounded-lg bg-dkc-ink">
                          {item.coverImageUrl && <Image src={item.coverImageUrl} alt="" fill sizes="56px" className="object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-semibold text-dkc-deep">{areaOf(item.area)?.name}</span>
                          <span className="mt-0.5 block text-sm font-semibold leading-snug">
                            <span className={s.ink}>{item.title}</span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link href="/training-centre#articles" className="group inline-flex items-center gap-2 text-sm font-semibold">
              กลับไปหน้าบทความทั้งหมด
              <ArrowRight className={`${s.nudge} h-4 w-4`} />
            </Link>
          </aside>
        </div>
      </article>

      <DkcFooter />
    </div>
  );
}
