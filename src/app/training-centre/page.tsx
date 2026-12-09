import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { dataCenterBg } from "@/lib/section-images";
import boardPhoto from "@/assets/sections/data-centre-board.jpg";
import { AREAS, COURSES, FEATURED_COURSE, TOPICS, areaOf, topicHref, topicsIn } from "@/lib/data-centre/catalog";
import { DataCentreLogo } from "@/components/brand/SectionLogos";
import { InView } from "@/components/academy/InView";
import { CountUp } from "@/components/play-and-learn/CountUp";
import { DkcFooter, DkcHeader } from "@/components/data-centre/DkcChrome";
import { HeroBoard, RondoBoard } from "@/components/data-centre/Boards";
import { AreaArt } from "@/components/data-centre/AreaArt";
import { CourseProgress } from "@/components/data-centre/CourseProgress";
import s from "@/components/data-centre/dkc.module.css";
import { ArrowDown, ArrowRight, Plus, Settings } from "lucide-react";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Data Knowledge Centre · ศูนย์ข้อมูลและบทความด้านเทคนิค",
  description: "คลิป บทความ และแบบทดสอบพร้อมเกียรติบัตร ด้านเทคนิคฟุตบอลสำหรับผู้ฝึกสอนไทย 3 หมวด Game Library · Practice · High Performance Environment ของฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย",
  path: "/training-centre",
});

const WRAP = "mx-auto max-w-7xl px-4 sm:px-6";
const i = (n: number) => ({ "--i": n }) as React.CSSProperties;
const delay = (sec: number) => ({ animationDelay: `${sec}s` });

function formatDate(date: Date) {
  return date.toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Bangkok" });
}

export default async function DataKnowledgeCentrePage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  // อ่านได้ทุกคน · ปุ่ม "จัดการข้อมูล" (ชื่อเดียวกับทุกหมวด) แสดงเฉพาะผู้ดูแลระบบ/เจ้าหน้าที่
  const user = await getCurrentUser();
  const { area } = await searchParams;
  const activeArea = AREAS.some((a) => a.key === area) ? area : undefined;

  const [articles, byArea] = await Promise.all([
    prisma.trainingArticle.findMany({ where: activeArea ? { area: activeArea } : undefined, orderBy: { createdAt: "desc" } }),
    prisma.trainingArticle.groupBy({ by: ["area"], _count: { _all: true } }),
  ]);
  const areaCount = (key: string) => byArea.find((a) => a.area === key)?._count._all ?? 0;
  const totalCount = byArea.reduce((n, a) => n + a._count._all, 0);
  const [lead, ...rest] = articles;
  const canManage = user?.role === "ADMIN" || user?.role === "STAFF";
  const course = FEATURED_COURSE;

  // แบบทดสอบ = หัวข้อที่ไม่แยกรุ่น + หลักสูตรที่เปิดแล้ว · ยังไม่มีบทความ → แสดงจำนวนหมวดแทน (ไม่โชว์เลข 0)
  const quizCount = TOPICS.filter((t) => !COURSES.some((c) => c.topic === t.slug)).length + COURSES.filter((c) => c.playlist).length;
  const stats = [
    totalCount > 0 ? { v: totalCount, l: "บทความทั้งหมด" } : { v: AREAS.length, l: "หมวด Area" },
    { v: TOPICS.length, l: "หัวข้อเรียนรู้" },
    { v: COURSES.reduce((n, c) => n + c.lessons.length, 0), l: "วิดีโอหลักสูตร" },
    { v: quizCount, l: "แบบทดสอบพร้อมเกียรติบัตร" },
  ];

  return (
    <div className={`${s.root} face-body min-h-screen overflow-x-clip bg-white text-dkc-ink`}>
      <DkcHeader
        links={[
          { href: "#areas", label: "หมวด Area" },
          { href: "#course", label: "หลักสูตร U12" },
          { href: "#articles", label: "บทความ" },
        ]}
        actions={
          canManage ? (
            <Link href="/training-centre/manage" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-dkc-ink px-3.5 text-sm font-semibold text-white hover:bg-black">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">จัดการข้อมูล</span>
            </Link>
          ) : undefined
        }
      />

      {/* ===== ส่วนบน: ชื่อศูนย์ + กระดานรูปแบบการเล่นที่ขยับได้ ===== */}
      <section className={`${WRAP} pb-10 pt-8 lg:pt-10`}>
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14">
          <div>
            <div className={`${s.up} flex items-center gap-4`} style={delay(0)}>
              <DataCentreLogo className="h-12 sm:h-14" />
              <p className="text-sm leading-snug text-dkc-ink/70">
                ฝ่ายเทคนิค
                <br />
                สมาคมกีฬาฟุตบอลแห่งประเทศไทย
              </p>
            </div>
            <h1 className="mt-6 text-[clamp(2.9rem,6vw,4.6rem)] font-bold leading-[0.9] tracking-tight text-dkc-ink">
              <span className={s.line}>
                <span style={delay(0.1)}>Data</span>
              </span>
              <span className={s.line}>
                <span style={delay(0.22)}>
                  <span className={s.mark}>Knowledge</span>
                </span>
              </span>
              <span className={s.line}>
                <span style={delay(0.34)}>Centre</span>
              </span>
            </h1>
            <p className={`${s.up} mt-5 text-2xl font-semibold sm:text-[1.6rem]`} style={delay(0.55)}>
              ศูนย์ข้อมูลและบทความด้านเทคนิค
            </p>
            <p className={`${s.up} mt-3 max-w-xl text-base leading-relaxed text-dkc-ink/70`} style={delay(0.65)}>
              ศูนย์รวบรวมข้อมูลและบทความวิเคราะห์ด้านเทคนิคและการฝึกอบรมของ ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ดูคลิป ทำแบบทดสอบ และรับเกียรติบัตรได้ทันที
            </p>
            <div className={`${s.up} mt-7 flex flex-wrap gap-3`} style={delay(0.78)}>
              <Link href={topicHref(course.slug)} className={`${s.cta} group inline-flex h-13 items-center gap-2 rounded-full bg-dkc-ink px-7 font-semibold text-white`}>
                เริ่มเรียน U12 {course.title}
                <ArrowRight className={`${s.nudge} h-4 w-4`} />
              </Link>
              <Link href="#areas" className="inline-flex h-13 items-center gap-2 rounded-full border-2 border-dkc-ink/20 px-7 font-semibold text-dkc-ink transition-colors hover:border-dkc-ink">
                ดูหมวด Area
                <ArrowDown className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className={s.up} style={delay(0.2)}>
            <HeroBoard />
          </div>
        </div>

        {/* ตัวเลขเรียงในแถบเดียว */}
        <dl className="mt-14 grid grid-cols-2 border-y-2 border-dkc-ink sm:grid-cols-4">
          {stats.map((st, n) => (
            <div key={st.l} className={`${s.up} flex flex-col-reverse gap-1 px-1 py-5 sm:px-6 ${n > 0 ? "sm:border-l-2 sm:border-dkc-ink/10" : ""} ${n % 2 ? "border-l-2 border-dkc-ink/10 pl-5 sm:pl-6" : ""} ${n > 1 ? "border-t-2 border-dkc-ink/10 sm:border-t-0" : ""}`} style={delay(0.9 + n * 0.08)}>
              <dt className="text-sm text-dkc-ink/65">{st.l}</dt>
              <dd className="face-display text-5xl font-bold leading-none text-dkc-ink sm:text-6xl">
                <CountUp value={String(st.v)} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ===== ภาพจากสนามจริง ===== */}
      <section className={`${WRAP} pt-16`}>
        <InView className="grid gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-10">
          <figure>
            <div className={`${s.photo} relative aspect-4/3 rounded-[1.5rem]`} style={i(0)}>
              <Image src={dataCenterBg} alt="ผู้ฝึกสอนอธิบายแผนการฝึกบนไวท์บอร์ดข้างสนาม" fill placeholder="blur" sizes="(min-width: 1280px) 42rem, (min-width: 768px) 56vw, 100vw" className="object-cover object-[45%_40%]" />
            </div>
            <figcaption className={`${s.rv} mt-3 text-sm text-dkc-ink/60`} style={i(3)}>
              การอบรมผู้ฝึกสอนข้างสนาม · อธิบายหัวข้อแบ็กขึ้นเกมรุกด้านข้างบนไวท์บอร์ด
            </figcaption>
          </figure>
          <div className="flex flex-col justify-between gap-8">
            <div>
              <h2 className="text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.15] tracking-tight normal-case">
                <span className={s.line}>
                  <span style={delay(0.1)}>จากกระดานข้างสนาม</span>
                </span>
                <span className={s.line}>
                  <span style={delay(0.22)}>
                    สู่ความรู้ที่<span className={s.mark}>เปิดดูได้ทุกคน</span>
                  </span>
                </span>
              </h2>
              <p className={`${s.rv} mt-5 max-w-md leading-relaxed text-dkc-ink/70`} style={i(4)}>
                บทความ คลิปวิดีโอ และแบบทดสอบพร้อมเกียรติบัตร จัดไว้เป็น 3 หมวด เลือกเรียนได้ตามหัวข้อที่สนใจ ไม่ต้องสมัครสมาชิก
              </p>
            </div>
            <figure>
              <div className={`${s.photo} relative aspect-16/9 rounded-[1.5rem]`} style={i(2)}>
                <Image src={boardPhoto} alt="กระดานแทคติกพร้อมหมุดผู้เล่นสองทีม" fill placeholder="blur" sizes="(min-width: 1280px) 32rem, (min-width: 768px) 40vw, 100vw" className="object-cover" />
              </div>
              <figcaption className={`${s.rv} mt-3 text-sm text-dkc-ink/60`} style={i(5)}>
                กระดานแทคติกในคลิปของหมวด Game Library
              </figcaption>
            </figure>
          </div>
        </InView>
      </section>

      {/* ===== หมวด Area ===== */}
      <section id="areas" className={`${WRAP} scroll-mt-20 pt-28`}>
        <InView className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[clamp(2.6rem,5vw,4rem)] font-bold leading-none">
            <span className={s.line}>
              <span>หมวด Area</span>
            </span>
          </h2>
          <p className={`${s.rv} max-w-sm text-dkc-ink/70`} style={i(2)}>
            เลือกหัวข้อเพื่อดูคลิป ทำแบบทดสอบ และรับเกียรติบัตร
          </p>
        </InView>
        <InView as="ol" className="mt-12 grid gap-6 lg:grid-cols-3">
          {AREAS.map((a, n) => {
            const topics = topicsIn(a.key);
            return (
              <li key={a.key} className={`${s.rv} ${s.card}`} style={i(n * 1.5)}>
                <div className="relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-dkc-ink p-7 text-white sm:p-8">
                  <span aria-hidden className={`${s.bar} absolute inset-x-0 top-0 h-2 bg-dkc-mint`} />
                  <div className="flex items-start justify-between gap-4">
                    <span className="face-display text-6xl font-bold leading-none text-dkc-mint">{a.no}</span>
                    <AreaArt area={a.key} className="h-16 w-auto sm:h-20" />
                  </div>
                  <h3 className="face-display mt-8 text-[1.9rem] font-bold uppercase leading-[1.05] text-dkc-mint">{a.name}</h3>
                  <p className="mt-2 font-semibold text-white/90">{a.th}</p>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">{a.text}</p>
                  <ul className="mt-7 flex flex-wrap gap-2">
                    {topics.map((t) => (
                      <li key={t.slug}>
                        <Link href={topicHref(t.slug)} className={`${s.chip} inline-flex items-center gap-1.5 rounded-full border-2 border-white/25 px-4 py-1.5 text-sm font-semibold text-white`}>
                          {t.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {areaCount(a.key) > 0 ? (
                    <Link href={`/training-centre?area=${a.key}#articles`} className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold text-dkc-mint">
                      {areaCount(a.key)} บทความในหมวดนี้
                      <ArrowRight className={`${s.nudge} h-4 w-4`} />
                    </Link>
                  ) : (
                    <p className="mt-auto pt-8 text-sm text-white/50">บทความในหมวดนี้ เร็วๆ นี้</p>
                  )}
                </div>
              </li>
            );
          })}
        </InView>
      </section>

      {/* ===== หลักสูตรแนะนำ: U12 12 Training Games ===== */}
      <section id="course" className={`${WRAP} scroll-mt-20 pt-28`}>
        <InView className="overflow-hidden rounded-[2rem] bg-dkc-mint text-dkc-ink">
          <div className="grid items-center gap-10 p-7 sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:p-14">
            <div>
              <p className={`${s.rv} text-sm font-semibold`} style={i(0)}>
                หลักสูตรแนะนำ · Coach Education
              </p>
              <h2 className="mt-4 text-[clamp(3rem,7vw,5.6rem)] font-bold leading-[0.9]">
                <span className={s.line}>
                  <span style={delay(0.05)}>U12</span>
                </span>
                <span className={s.line}>
                  <span style={delay(0.15)}>{course.title}</span>
                </span>
              </h2>
              <p className={`${s.rv} mt-6 text-xl font-semibold`} style={i(3)}>
                {course.th}
              </p>
              <p className={`${s.rv} mt-2 max-w-md leading-relaxed text-dkc-ink/80`} style={i(4)}>
                บทนำ + 12 เกม รวม {course.lessons.length} วิดีโอ ดูครบทุกคลิปเพื่อปลดล็อกแบบทดสอบและเกียรติบัตร
              </p>
              <div className={`${s.rv} mt-7 max-w-md`} style={i(5)}>
                <CourseProgress slug={course.slug} total={course.lessons.length} />
              </div>
              <div className={`${s.rv} mt-8 flex flex-wrap items-center gap-3`} style={i(6)}>
                <Link href={topicHref(course.slug)} className="group inline-flex h-13 items-center gap-2 rounded-full bg-dkc-ink px-7 font-semibold text-white transition-colors hover:bg-black">
                  เข้าเรียน
                  <ArrowRight className={`${s.nudge} h-4 w-4`} />
                </Link>
                {COURSES.filter((c) => !c.playlist).map((c) => (
                  <span key={c.slug} className="inline-flex h-10 items-center rounded-full border-2 border-dkc-ink/25 px-4 text-sm font-semibold text-dkc-ink/70">
                    {c.level} เร็วๆ นี้
                  </span>
                ))}
              </div>
            </div>
            <div className={`${s.rv} mx-auto w-full max-w-md`} style={i(2)}>
              <RondoBoard />
              <p className="mt-3 text-center text-sm font-semibold">เกมที่ 1 · Rondo เกมลิงชิงบอล</p>
            </div>
          </div>
          <ol className="grid border-t-2 border-dkc-ink/15 sm:grid-cols-2 lg:grid-cols-4">
            {course.lessons.slice(1).map((l, n) => (
              <li key={l.name} className={`${s.rvLeft} flex gap-3 border-b-2 border-dkc-ink/10 px-7 py-4 sm:px-10 lg:px-8`} style={i(n * 0.5 + 2)}>
                <span className="face-display w-8 flex-none text-xl font-bold leading-6">{String(n + 1).padStart(2, "0")}</span>
                <span className="min-w-0 text-sm leading-snug">
                  <span className="block font-semibold">{l.name}</span>
                  <span className="block text-dkc-ink/70">{l.th}</span>
                </span>
              </li>
            ))}
          </ol>
        </InView>
      </section>

      {/* ===== บทความ ===== */}
      <section id="articles" className={`${WRAP} scroll-mt-20 pt-28`}>
        <InView className="flex flex-wrap items-end justify-between gap-6 border-b-2 border-dkc-ink pb-5">
          <h2 className="text-[clamp(2.6rem,5vw,4rem)] font-bold leading-none">
            <span className={s.line}>
              <span>{activeArea ? areaOf(activeArea)?.name : "บทความล่าสุด"}</span>
            </span>
          </h2>
          <nav aria-label="หมวดบทความ" className={`${s.rv} flex flex-wrap gap-1.5 text-sm`} style={i(2)}>
            {[{ key: undefined, name: "ทั้งหมด" }, ...AREAS].map((a) => {
              const on = activeArea === a.key;
              return (
                <Link
                  key={a.name}
                  href={a.key ? `/training-centre?area=${a.key}#articles` : "/training-centre#articles"}
                  aria-current={on ? "page" : undefined}
                  className={`rounded-full border-2 px-4 py-1.5 font-semibold transition-colors ${on ? "border-dkc-ink bg-dkc-ink text-dkc-mint" : `${s.chip} border-dkc-ink/15 text-dkc-ink/75`}`}
                >
                  {a.name}
                </Link>
              );
            })}
          </nav>
        </InView>

        {articles.length === 0 ? (
          <InView className="mt-10 grid items-center gap-8 rounded-[1.75rem] bg-dkc-soft p-8 sm:p-12 md:grid-cols-[auto_minmax(0,1fr)_auto]">
            <svg viewBox="0 0 120 84" aria-hidden className="h-20 w-auto">
              <rect x={6} y={8} width={108} height={70} rx={6} pathLength={1} className={s.draw} fill="none" stroke="#2d302f" strokeWidth={2.4} />
              <path d="M22 28 H78 M22 42 H96 M22 56 H64" pathLength={1} className={s.draw} style={delay(0.4)} fill="none" stroke="#00b89c" strokeWidth={3} strokeLinecap="round" />
            </svg>
            <div>
              <p className={`${s.rv} text-2xl font-bold`}>ยังไม่มีบทความในหมวดนี้</p>
              <p className={`${s.rv} mt-2 max-w-lg text-dkc-ink/70`} style={i(1)}>
                อยู่ระหว่างการพัฒนา เร็วๆ นี้จะมีบทความวิเคราะห์เทคนิคเพิ่มเติม ระหว่างนี้เรียนจากคลิปในหมวด Area ได้เลย
              </p>
            </div>
            {canManage && (
              <Link href="/training-centre/manage" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-dkc-ink px-6 text-sm font-semibold text-white hover:bg-black">
                <Plus className="h-4 w-4" />
                เพิ่มบทความ
              </Link>
            )}
          </InView>
        ) : (
          <div className="mt-10 space-y-10">
            {lead && (
              <InView>
                <Link href={`/training-centre/${lead.id}`} className={`${s.story} ${s.rv} group grid overflow-hidden rounded-[1.75rem] border-2 border-dkc-ink/10 transition-colors hover:border-dkc-ink lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]`}>
                  <div className="relative aspect-16/10 overflow-hidden bg-dkc-ink lg:aspect-auto lg:min-h-96">
                    {lead.coverImageUrl ? (
                      <Image src={lead.coverImageUrl} alt={lead.title} fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" />
                    ) : (
                      <span className="face-display absolute bottom-6 left-7 text-4xl font-bold uppercase text-dkc-mint">{areaOf(lead.area)?.name}</span>
                    )}
                  </div>
                  <div className="flex flex-col p-7 sm:p-10">
                    <p className="text-sm text-dkc-ink/60">
                      <span className="font-semibold text-dkc-deep">{areaOf(lead.area)?.name}</span>
                      {lead.theme && <> · {lead.theme}</>}
                      {lead.ageGroup && <> · {lead.ageGroup}</>}
                    </p>
                    <h3 className="mt-4 text-3xl font-bold leading-snug sm:text-4xl">
                      <span className={s.ink}>{lead.title}</span>
                    </h3>
                    <p className="mt-4 leading-relaxed text-dkc-ink/70">{lead.excerpt}</p>
                    <p className="mt-auto flex items-center justify-between gap-3 border-t-2 border-dkc-ink/10 pt-5 text-sm">
                      <span className="text-dkc-ink/60">{formatDate(lead.createdAt)}</span>
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        อ่านบทความ
                        <ArrowRight className={`${s.nudge} h-4 w-4`} />
                      </span>
                    </p>
                  </div>
                </Link>
              </InView>
            )}
            {rest.length > 0 && (
              <InView as="ul" className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((a, n) => (
                  <li key={a.id} className={s.rv} style={i(n % 3)}>
                    <Link href={`/training-centre/${a.id}`} className={`${s.story} group block`}>
                      <div className="relative aspect-video overflow-hidden rounded-[1.25rem] bg-dkc-ink">
                        {a.coverImageUrl ? (
                          <Image src={a.coverImageUrl} alt={a.title} fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                        ) : (
                          <span className="face-display absolute bottom-4 left-5 text-2xl font-bold uppercase text-dkc-mint">{areaOf(a.area)?.name}</span>
                        )}
                      </div>
                      <p className="mt-4 text-xs text-dkc-ink/60">
                        <span className="font-semibold text-dkc-deep">{areaOf(a.area)?.name}</span>
                        {a.theme && <> · {a.theme}</>}
                        {a.ageGroup && <> · {a.ageGroup}</>}
                      </p>
                      <h3 className="mt-2 text-xl font-bold leading-snug">
                        <span className={s.ink}>{a.title}</span>
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-dkc-ink/70">{a.excerpt}</p>
                      <p className="mt-3 text-xs text-dkc-ink/55">{formatDate(a.createdAt)}</p>
                    </Link>
                  </li>
                ))}
              </InView>
            )}
          </div>
        )}
      </section>

      <DkcFooter />
    </div>
  );
}
