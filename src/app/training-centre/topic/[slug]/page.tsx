import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  COURSE_QUIZ,
  areaHref,
  areaOf,
  courseBySlug,
  coursesOf,
  topicBySlug,
  topicHref,
  topicsIn,
  type Area,
  type Course,
  type Topic,
} from "@/lib/data-centre/catalog";
import { InView } from "@/components/academy/InView";
import { DkcFooter, DkcHeader } from "@/components/data-centre/DkcChrome";
import { AreaArt } from "@/components/data-centre/AreaArt";
import { QuizBlock } from "@/components/data-centre/QuizBlock";
import { CoursePlayer } from "@/components/data-centre/CoursePlayer";
import { CourseProgress } from "@/components/data-centre/CourseProgress";
import { TopicSteps } from "@/components/data-centre/Progress";
import s from "@/components/data-centre/dkc.module.css";
import { ArrowLeft, ArrowRight, ChevronRight, Lock, Play } from "lucide-react";
import { pageMeta } from "@/lib/seo";

// หน้าหัวข้อของ Data Knowledge Center: /training-centre/topic/<slug>
// - หัวข้อทั่วไป = คลิป (ถ้ามี) + แบบทดสอบ + เกียรติบัตร
// - coach-education = เลือกรุ่นอายุ U12 / U15 / U17
// - coach-education-u12 = หลักสูตรเพลย์ลิสต์ ดูครบทุกคลิปก่อนสอบ

type Resolved =
  | { kind: "topic"; topic: Topic; area: Area }
  | { kind: "levels"; topic: Topic; area: Area }
  | { kind: "course"; course: Course; topic: Topic; area: Area };

function resolve(slug: string): Resolved | null {
  const course = courseBySlug(slug);
  if (course) {
    const topic = topicBySlug(course.topic);
    const area = topic && areaOf(topic.area);
    return topic && area ? { kind: "course", course, topic, area } : null;
  }
  const topic = topicBySlug(slug);
  const area = topic && areaOf(topic.area);
  if (!topic || !area) return null;
  return coursesOf(topic.slug).length
    ? { kind: "levels", topic, area }
    : { kind: "topic", topic, area };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const r = resolve((await params).slug);
  if (!r) return { title: "ไม่พบหัวข้อ" };
  const name =
    r.kind === "course"
      ? `${r.topic.name} ${r.course.level} · ${r.course.title}`
      : r.topic.name;
  const description =
    r.kind === "course"
      ? `${r.course.th} ${r.course.lessons.length} วิดีโอ พร้อมแบบทดสอบและเกียรติบัตร`
      : `${r.topic.th} — ${r.topic.text} พร้อมแบบทดสอบและเกียรติบัตร`;
  return pageMeta({
    title: `${name} · Data Knowledge Center`,
    description,
    path: `/training-centre/topic/${(await params).slug}`,
  });
}

const WRAP = "mx-auto max-w-7xl px-4 sm:px-6";
const delay = (sec: number) => ({ animationDelay: `${sec}s` });
const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

export default async function TopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) notFound();
  const { topic, area } = r;

  const articles = await prisma.trainingArticle.findMany({
    where: { area: area.key },
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  const siblings = topicsIn(area.key).filter((t) => t.slug !== topic.slug);

  const crumbs = [
    { href: "/training-centre", label: "Data Knowledge Center" },
    { href: areaHref(area), label: area.name },
    ...(r.kind === "course"
      ? [{ href: topicHref(topic.slug), label: topic.name }]
      : []),
  ];
  const title =
    r.kind === "course"
      ? [`${topic.name} ${r.course.level}`, r.course.title]
      : [topic.name];
  const thai = r.kind === "course" ? r.course.th : topic.th;
  const text =
    r.kind === "course"
      ? r.course.playlist
        ? `บทนำ + ${r.course.lessons.length - 1} เกม ดูให้ครบทุกคลิปตามลำดับเพื่อปลดล็อกแบบทดสอบและเกียรติบัตร`
        : "หลักสูตรรุ่นนี้กำลังจัดทำ"
      : topic.text;

  return (
    <div
      className={`${s.root} face-body min-h-screen overflow-x-clip bg-white text-dkc-ink`}
    >
      <DkcHeader
        actions={
          <Link
            href={crumbs[crumbs.length - 1].href}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-dkc-ink/80 hover:bg-dkc-soft"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">
              {r.kind === "course" ? "เลือกรุ่นอายุ" : "หัวข้อทั้งหมด"}
            </span>
          </Link>
        }
      />

      {/* ===== หัวเรื่อง ===== */}
      <section className={`${WRAP} pt-8 lg:pt-12`}>
        <nav
          aria-label="ตำแหน่งของหน้านี้"
          className={`${s.up} flex flex-wrap items-center gap-1.5 text-sm text-dkc-ink/60`}
        >
          {crumbs.map((c) => (
            <span key={c.href} className="inline-flex items-center gap-1.5">
              <Link
                href={c.href}
                className="underline decoration-dkc-ink/20 underline-offset-4 hover:text-dkc-ink hover:decoration-dkc-mint"
              >
                {c.label}
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          ))}
          <span className="font-semibold text-dkc-ink">
            {r.kind === "course" ? r.course.level : topic.name}
          </span>
        </nav>
        <div className="mt-8 grid items-end gap-8 border-b-2 border-dkc-ink pb-10 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p
              className={`${s.up} inline-flex items-center gap-2 rounded-full bg-dkc-ink px-3.5 py-1 text-sm font-semibold text-dkc-mint`}
              style={delay(0.05)}
            >
              <span className="face-display">{area.no}</span> {area.name}
            </p>
            <h1 className="mt-5 text-[clamp(2.8rem,7vw,5.6rem)] font-bold leading-[0.92] tracking-tight">
              {title.map((t, n) => (
                <span key={t} className={s.line}>
                  <span style={delay(0.12 + n * 0.12)}>
                    {n === title.length - 1 ? (
                      <span className={s.mark}>{t}</span>
                    ) : (
                      t
                    )}
                  </span>
                </span>
              ))}
            </h1>
            <p
              className={`${s.up} mt-5 text-2xl font-semibold`}
              style={delay(0.45)}
            >
              {thai}
            </p>
            <p
              className={`${s.up} mt-2 max-w-2xl leading-relaxed text-dkc-ink/70`}
              style={delay(0.55)}
            >
              {text}
            </p>
          </div>
          <div
            className={`${s.up} hidden rounded-[1.5rem] bg-dkc-ink p-6 lg:block`}
            style={delay(0.3)}
          >
            <AreaArt area={area.key} className="h-28 w-auto" />
          </div>
        </div>
      </section>

      {/* ===== เนื้อหา ===== */}
      <section className={`${WRAP} pt-10`}>
        {/* ขั้นตอนของหน้านี้ + สถานะของผู้เรียน */}
        {(r.kind === "topic" || (r.kind === "course" && r.course.playlist)) && (
          <div className="mb-12">
            <TopicSteps
              slug={r.kind === "course" ? r.course.slug : topic.slug}
              mode={r.kind === "course" ? "course" : topic.video ? "video" : "novideo"}
              lessons={r.kind === "course" ? r.course.lessons.length : 0}
            />
          </div>
        )}
        {r.kind === "course" && r.course.playlist && (
          <CoursePlayer
            course={r.course}
            topic={`${topic.name} ${r.course.level}`}
            area={area.name}
            quiz={COURSE_QUIZ}
          />
        )}

        {r.kind === "course" && !r.course.playlist && (
          <div className="flex flex-wrap items-center gap-5 rounded-[1.5rem] bg-dkc-soft p-8">
            <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-dkc-ink text-dkc-mint">
              <Lock className="h-6 w-6" />
            </span>
            <p className="min-w-0 flex-1 text-xl font-bold">
              หลักสูตร {r.course.level} กำลังจัดทำ เร็วๆ นี้
            </p>
            <Link
              href={topicHref("coach-education-u12")}
              className={`${s.cta} inline-flex h-12 items-center gap-2 rounded-full bg-dkc-ink px-6 font-semibold text-white`}
            >
              เรียน U12 ไปก่อน
              <ArrowRight className={`${s.nudge} h-4 w-4`} />
            </Link>
          </div>
        )}

        {r.kind === "levels" && (
          <InView as="ol" className="grid gap-6 md:grid-cols-3">
            {coursesOf(topic.slug).map((c, n) => {
              const open = !!c.playlist;
              const body = (
                <>
                  <span className="face-display text-[clamp(4rem,9vw,7rem)] font-bold leading-none">
                    {c.level}
                  </span>
                  <span className="mt-4 block text-lg font-semibold">
                    {open ? c.title : "เร็วๆ นี้"}
                  </span>
                  <span
                    className={`mt-1 block text-sm ${open ? "text-dkc-ink/75" : "text-dkc-ink/55"}`}
                  >
                    {open
                      ? `${c.th} · ${c.lessons.length} วิดีโอ`
                      : "หลักสูตรรุ่นนี้กำลังจัดทำ"}
                  </span>
                  {open && (
                    <div className="mt-8">
                      <CourseProgress slug={c.slug} total={c.lessons.length} />
                      <span className="mt-6 inline-flex items-center gap-2 font-semibold">
                        เข้าเรียน
                        <ArrowRight className={`${s.nudge} h-4 w-4`} />
                      </span>
                    </div>
                  )}
                </>
              );
              return (
                <li
                  key={c.slug}
                  className={`${s.rv} ${open ? s.card : ""}`}
                  style={i(n)}
                >
                  {open ? (
                    <Link
                      href={topicHref(c.slug)}
                      className="block h-full rounded-[1.75rem] bg-dkc-mint p-8 text-dkc-ink"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div
                      aria-disabled
                      className="h-full rounded-[1.75rem] border-2 border-dashed border-dkc-ink/20 p-8 text-dkc-ink/45"
                    >
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </InView>
        )}

        {r.kind === "topic" &&
          (topic.video ? (
            <div className="grid gap-14">
              <div
                className={`${s.photo} ${s.now} relative aspect-video overflow-hidden rounded-[1.5rem] bg-dkc-ink`}
              >
                <iframe
                  src={`https://www.youtube.com/embed/${topic.video}?rel=0&modestbranding=1&playsinline=1`}
                  title={`คลิป ${topic.name}`}
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0 h-full w-full"
                />
              </div>
              <div className="max-w-3xl">
                <QuizBlock
                  slug={topic.slug}
                  topic={topic.name}
                  area={area.name}
                  questions={topic.quiz}
                />
              </div>
            </div>
          ) : (
            // ยังไม่มีคลิป: แบบทดสอบเป็นหลัก กล่องแจ้งคลิปอยู่ข้างๆ (มือถืออยู่บนแบบทดสอบ)
            <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
              <aside
                className={`${s.up} flex items-center gap-5 rounded-[1.5rem] bg-dkc-ink p-6 text-white lg:sticky lg:top-24 lg:order-2 lg:flex-col lg:items-start lg:p-8`}
                style={delay(0.5)}
              >
                <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-dkc-mint text-dkc-ink">
                  <Play className="h-6 w-6" />
                </span>
                <span>
                  <span className="block text-xl font-bold">
                    คลิปหัวข้อนี้กำลังจะมา
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-white/65">
                    ระหว่างนี้ทำแบบทดสอบได้เลย ผ่านแล้วรับเกียรติบัตรทันที
                  </span>
                </span>
              </aside>
              <QuizBlock
                slug={topic.slug}
                topic={topic.name}
                area={area.name}
                questions={topic.quiz}
              />
            </div>
          ))}
      </section>

      {/* ===== หัวข้ออื่นในหมวด + บทความ ===== */}
      <section className={`${WRAP} pt-24`}>
        <InView className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h2 className="text-3xl font-bold">
              <span className={s.line}>
                <span>หัวข้ออื่นใน {area.name}</span>
              </span>
            </h2>
            <ul className="mt-6 space-y-2">
              {siblings.map((t, n) => (
                <li key={t.slug} className={s.rvLeft} style={i(n + 1)}>
                  <Link
                    href={topicHref(t.slug)}
                    className={`${s.chip} group flex items-center justify-between gap-3 rounded-2xl border-2 border-dkc-ink/10 px-5 py-4`}
                  >
                    <span>
                      <span className="face-display block text-lg font-bold uppercase">
                        {t.name}
                      </span>
                      <span className="block text-sm text-dkc-ink/65">
                        {t.th}
                      </span>
                    </span>
                    <ArrowRight className={`${s.nudge} h-4 w-4 flex-none`} />
                  </Link>
                </li>
              ))}
              {siblings.length === 0 && (
                <li className="text-dkc-ink/60">หมวดนี้มีหัวข้อเดียว</li>
              )}
            </ul>
          </div>
          <div>
            <h2 className="text-3xl font-bold">
              <span className={s.line}>
                <span>บทความในหมวด</span>
              </span>
            </h2>
            {articles.length === 0 ? (
              <p
                className={`${s.rv} mt-6 rounded-2xl bg-dkc-soft p-6 text-dkc-ink/70`}
                style={i(1)}
              >
                ยังไม่มีบทความในหมวดนี้ เร็วๆ นี้จะมีบทความวิเคราะห์เทคนิคเพิ่มเติม
              </p>
            ) : (
              <ul className="mt-6 grid gap-6 sm:grid-cols-3">
                {articles.map((a, n) => (
                  <li key={a.id} className={s.rv} style={i(n + 1)}>
                    <Link
                      href={`/training-centre/${a.id}`}
                      className={`${s.story} group block`}
                    >
                      <div className="relative aspect-video overflow-hidden rounded-xl bg-dkc-ink">
                        {a.coverImageUrl && (
                          <Image
                            src={a.coverImageUrl}
                            alt={a.title}
                            fill
                            sizes="(min-width: 640px) 16rem, 100vw"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <h3 className="mt-3 font-bold leading-snug">
                        <span className={s.ink}>{a.title}</span>
                      </h3>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </InView>
      </section>

      <DkcFooter />
    </div>
  );
}
