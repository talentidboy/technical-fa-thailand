import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { HistoryScroller, Magnetic, Parallax, Rv, Tilt } from "@/components/fa-home/FaMotion";
import { h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { ABOUT, ABOUT_CONCEPT, ABOUT_HISTORY, CENTURY_ONE, MILESTONES, PRESIDENTS, STRATEGIES, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("about").th, description: ABOUT.lead, path: "/about" });

// แถวในสนามของทีมชาติสยามชุดแรก ตามตำแหน่งในต้นฉบับ จากกองหน้าบนสุดลงไปผู้รักษาประตู
const PITCH_ORDER = ["กองหน้า", "กองกลาง", "กองหลัง", "ผู้รักษาประตู"];

// เกี่ยวกับสมาคมฯ — เนื้อหาจากหน้า "เกี่ยวกับสมาคมฯ" ของเว็บไซต์ทางการ ครบทุกส่วน (ข้อความอยู่ที่ src/lib/fa-home.ts)
// ข้อความนำตัวใหญ่ + ข้อมูลสำคัญ · หมุดหมาย (ปีตัวใหญ่เปลี่ยนตามการเลื่อน) · ภูเขาน้ำแข็ง · 12 กลยุทธ์ (พื้นเข้ม) · ประวัติ · ศตวรรษที่ ๑ (ผังในสนาม) · ทำเนียบนายกสมาคม
export default function AboutPage() {
  const pitch = PITCH_ORDER.map((p) => CENTURY_ONE.firstTeam.find((g) => g.pos === p)).filter((g) => !!g);
  return (
    <PageShell>
      <PageHead id="about" title="เกี่ยวกับสมาคมฯ" intro={ABOUT.founding} image={faCover("ALOG-")}>
        <p className="flex flex-wrap gap-2 text-sm">
          {["ก่อตั้ง พ.ศ. 2459", "สมาชิกฟีฟ่า พ.ศ. 2468", "สมาชิกเอเอฟซี พ.ศ. 2497"].map((t) => (
            <span key={t} className="rounded-full bg-white/10 px-4 py-1.5 backdrop-blur">
              {t}
            </span>
          ))}
        </p>
      </PageHead>

      {/* เกี่ยวกับสมาคมฯ */}
      <section className={`${WRAP} grid gap-10 pt-16 sm:pt-24 lg:grid-cols-12 lg:gap-14`}>
        <div className="lg:col-span-7">
          <SectionTitle kicker="About FA Thailand" title="สมาคมกีฬาฟุตบอลแห่งประเทศไทย" />
          <Rv className="mt-8">
            <p className={`${h} text-xl font-medium leading-relaxed text-[#041627] sm:text-2xl`}>{ABOUT.lead}</p>
          </Rv>
        </div>
        <dl className="grid content-start gap-3 lg:col-span-5">
          {ABOUT.facts.map((f, i) => (
            <Rv key={f.k} v="right" delay={i * 90}>
              <div className="flex items-start gap-4 rounded-[1.25rem] bg-white px-5 py-4 ring-1 ring-[#041627]/5">
                <span className={`${h} mt-0.5 text-sm font-bold text-[#C9A94E]`}>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <dt className="text-xs text-slate-500">{f.k}</dt>
                  <dd className="mt-0.5 font-semibold text-[#041627]">{f.v}</dd>
                </div>
              </div>
            </Rv>
          ))}
        </dl>
      </section>

      {/* หมุดหมายสำคัญ */}
      <section className="mt-24 bg-white py-24 sm:mt-32 sm:py-32">
        <div className={WRAP}>
          <SectionTitle kicker="Milestones" title="หมุดหมายสำคัญ" className="mb-14" />
          <HistoryScroller
            items={MILESTONES}
            media={
              <div className="relative aspect-4/3 overflow-hidden rounded-[1.75rem] bg-[#0C3A5D]">
                <Parallax speed={-0.08} className="absolute inset-x-0 -inset-y-10">
                  <Image src={CENTURY_ONE.image} alt="ทีมชาติสยามชุดแรก พ.ศ. 2458" fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover grayscale" />
                </Parallax>
              </div>
            }
          />
        </div>
      </section>

      {/* ปรัชญาการพัฒนา (ภูเขาน้ำแข็ง) */}
      <section className={`${WRAP} pt-24 sm:pt-32`}>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
          <div>
            <SectionTitle kicker="Thai Football Iceberg" title={ABOUT_CONCEPT.title} />
            <Rv className="mt-6">
              <p className="leading-relaxed text-slate-600">{ABOUT_CONCEPT.intro}</p>
            </Rv>
          </div>
          <Rv v="clip">
            <Tilt className="rounded-[2rem]" max={4}>
              <div className="overflow-hidden rounded-[2rem] bg-[#0C3A5D] shadow-[0_40px_70px_-40px_rgb(4_22_39/0.7)]">
                <Image src={ABOUT_CONCEPT.image} alt="Thai Football Iceberg: ส่วนเหนือน้ำคือทีมชาติ ส่วนใต้น้ำคือการพัฒนาด้านเทคนิค" width={838} height={599} sizes="(min-width: 1024px) 38rem, 100vw" className="h-auto w-full" />
              </div>
            </Tilt>
          </Rv>
        </div>
        <Rv className="mt-14">
          <p className={`${h} text-xl font-semibold text-[#041627]`}>{ABOUT_CONCEPT.principlesIntro}</p>
        </Rv>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ABOUT_CONCEPT.principles.map((p, i) => (
            <li key={p.t}>
              <Rv v="up" delay={i * 100} className="h-full">
                <div className="h-full rounded-[1.5rem] bg-white p-6 ring-1 ring-[#041627]/5">
                  <span className={`${h} text-4xl font-bold text-[#E3C46B]`}>{String(i + 1).padStart(2, "0")}</span>
                  <p className={`${h} mt-3 text-lg font-semibold text-[#041627]`}>{p.t}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.d}</p>
                </div>
              </Rv>
            </li>
          ))}
        </ul>
        <Rv className="mt-14">
          <p className={`${h} text-xl font-semibold text-[#041627]`}>{ABOUT_CONCEPT.layersIntro}</p>
        </Rv>
        <ol className="mt-5 grid gap-5 md:grid-cols-2">
          {ABOUT_CONCEPT.layers.map((l, i) => (
            <li key={l.label}>
              <Rv v={i === 0 ? "left" : "right"} className="h-full">
                <div className={`h-full rounded-[2rem] p-7 sm:p-10 ${i === 0 ? "bg-linear-to-br from-[#D9ECFB] to-white text-[#041627]" : "bg-linear-to-br from-[#0C3A5D] to-[#041627] text-white"}`}>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${i === 0 ? "bg-[#041627] text-white" : "bg-[#E3C46B] text-[#041627]"}`}>{l.label}</span>
                  <p className={`${h} mt-4 text-2xl font-bold leading-snug`}>{l.title}</p>
                  <div className={`mt-4 space-y-3 text-sm leading-relaxed ${i === 0 ? "text-slate-600" : "text-white/75"}`}>
                    {l.text.map((t) => (
                      <p key={t.slice(0, 24)}>{t}</p>
                    ))}
                  </div>
                </div>
              </Rv>
            </li>
          ))}
        </ol>
      </section>

      {/* 12 กลยุทธ์ */}
      <section className="relative isolate mt-24 overflow-hidden bg-[#041627] py-24 text-white sm:mt-32 sm:py-32">
        <Parallax speed={0.2} className="pointer-events-none absolute inset-x-0 top-1/4 -z-10 select-none text-center">
          <span aria-hidden className={`${h} ${fx.outline} block text-[36vw] font-bold leading-none text-white/[0.06]`}>
            12
          </span>
        </Parallax>
        <div className={WRAP}>
          <SectionTitle kicker="12 Strategies on Thai Football Development" title="12 กลยุทธ์การพัฒนาฟุตบอลไทย" light />
          <ol className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {STRATEGIES.map((s, i) => (
              <li key={s.en}>
                <Rv v="clip" delay={(i % 4) * 90} className="h-full">
                  <Tilt className="h-full rounded-[1.5rem]">
                    <div className="relative isolate flex h-full min-h-44 flex-col justify-between overflow-hidden rounded-[1.5rem] bg-white/[0.06] p-5 ring-1 ring-white/10 transition-colors duration-300 group-hover:bg-white/[0.1] sm:p-6">
                      <span className={`${h} text-4xl font-bold text-transparent [-webkit-text-stroke:1.5px_#E3C46B] sm:text-5xl`}>{String(i + 1).padStart(2, "0")}</span>
                      <span>
                        <span className={`${h} block text-lg font-semibold leading-snug`}>{s.th}</span>
                        <span className="mt-1 block text-xs text-white/50">{s.en}</span>
                      </span>
                    </div>
                  </Tilt>
                </Rv>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ประวัติ */}
      <section className={`${WRAP} grid gap-10 pt-24 sm:pt-32 lg:grid-cols-12 lg:gap-14`}>
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionTitle kicker="History" title={ABOUT_HISTORY.title} />
          </div>
        </div>
        <div className="space-y-6 text-lg leading-relaxed text-slate-700 lg:col-span-8">
          {ABOUT_HISTORY.paragraphs.map((t, i) => (
            <Rv key={t.slice(0, 24)} delay={60}>
              <p className={i === 0 ? "text-xl font-medium text-[#041627]" : undefined}>{t}</p>
            </Rv>
          ))}
        </div>
      </section>

      {/* ศตวรรษที่ ๑ */}
      <section id="century" className="mt-24 scroll-mt-24 bg-white py-24 sm:mt-32 sm:py-32">
        <div className={WRAP}>
          <SectionTitle kicker="Century I" title={CENTURY_ONE.title} className="mb-12" />
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <Rv v="clip">
                <div className="group relative aspect-740/436 overflow-hidden rounded-[2rem] bg-[#0C3A5D]">
                  <Image src={CENTURY_ONE.image} alt="ทีมชาติสยามชุดแรก คณะฟุตบอลสยาม พ.ศ. 2458" fill sizes="(min-width: 1024px) 44rem, 100vw" className="object-cover grayscale transition-[filter,transform] duration-700 group-hover:scale-[1.03] group-hover:grayscale-0" />
                </div>
              </Rv>
              <Rv className="mt-6">
                <p className="text-lg leading-relaxed text-slate-700">{CENTURY_ONE.intro}</p>
              </Rv>
            </div>
            {/* ผังในสนามของ 11 คนแรก */}
            <Rv v="scale" className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-b from-[#1F7A4C] to-[#155B38] p-5 text-white shadow-[0_40px_70px_-40px_rgb(4_22_39/0.7)] sm:p-7">
                <span aria-hidden className="pointer-events-none absolute inset-4 rounded-[1.25rem] border-2 border-white/25" />
                <span aria-hidden className="pointer-events-none absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2 bg-white/25" />
                <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/25" />
                <span aria-hidden className="pointer-events-none absolute bottom-4 left-1/2 h-14 w-40 -translate-x-1/2 rounded-t-xl border-2 border-b-0 border-white/25" />
                <p className={`${h} relative text-center text-sm font-bold uppercase tracking-[0.2em] text-white/80`}>ทีมชาติสยามชุดแรก · 2458</p>
                <div className="relative mt-4 flex min-h-[26rem] flex-col justify-between gap-4 py-2">
                  {pitch.map((g, gi) => (
                    <div key={g.pos}>
                      <p className="mb-2 text-center text-[11px] font-semibold text-white/60">{g.pos}</p>
                      <ul className="flex flex-wrap justify-center gap-1.5">
                        {g.names.map((n, k) => (
                          <li key={n}>
                            <Rv v="scale" delay={gi * 150 + k * 70}>
                              <span className="block rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#155B38] shadow-md sm:text-sm">{n}</span>
                            </Rv>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </Rv>
          </div>
          <div className="mt-12 columns-1 gap-12 text-lg leading-relaxed text-slate-700 lg:columns-2">
            {CENTURY_ONE.paragraphs.map((t) => (
              <Rv key={t.slice(0, 24)} className="mb-5 break-inside-avoid">
                <p>{t}</p>
              </Rv>
            ))}
          </div>
        </div>
      </section>

      {/* ทำเนียบนายกสมาคม */}
      <section className={`${WRAP} pt-24 sm:pt-32`}>
        <SectionTitle kicker="Presidents" title="ทำเนียบนายกสมาคมฯ" href="/organization" more="สภากรรมการชุดปัจจุบัน" className="mb-12" />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRESIDENTS.map((p, i) => {
            const now = i === PRESIDENTS.length - 1;
            return (
              <li key={p.name}>
                <Rv v="up" delay={(i % 3) * 80} className="h-full">
                  <div className={`flex h-full items-center gap-4 rounded-[1.25rem] p-4 transition-transform duration-300 hover:-translate-y-1 sm:p-5 ${now ? "bg-[#041627] text-white" : "bg-white ring-1 ring-[#041627]/5"}`}>
                    <span className={`${h} flex h-12 w-12 flex-none items-center justify-center rounded-full text-lg font-bold ${now ? "bg-[#E3C46B] text-[#041627]" : "bg-[#F2F5F9] text-[#0C3A5D]"}`}>{i + 1}</span>
                    <span className="min-w-0">
                      <span className={`${h} block font-semibold leading-snug ${now ? "text-white" : "text-[#041627]"}`}>{p.name}</span>
                      {p.note && <span className={`block text-xs ${now ? "text-white/70" : "text-slate-500"}`}>({p.note})</span>}
                      <span className={`mt-0.5 block text-xs font-semibold ${now ? "text-[#E3C46B]" : "text-[#9B7F2E]"}`}>พ.ศ. {p.term}</span>
                    </span>
                  </div>
                </Rv>
              </li>
            );
          })}
        </ol>
        <Rv className="mt-10">
          <Magnetic>
            <Link href="/organization" className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#041627] py-2 pl-6 pr-2 text-sm font-bold text-white transition-colors hover:bg-[#0C3A5D] active:scale-[0.97]">
              สภากรรมการชุดปัจจุบัน
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E3C46B] text-[#041627] transition-transform duration-300 group-hover:rotate-[-45deg]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </Magnetic>
        </Rv>
      </section>
      <PageNav id="about" />
    </PageShell>
  );
}
