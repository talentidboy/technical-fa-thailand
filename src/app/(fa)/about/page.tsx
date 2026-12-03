import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { BTN_GOLD, BTN_SOFT, CARD, Eyebrow, h } from "@/components/fa-home/ui";
import {
  ABOUT,
  ABOUT_CONCEPT,
  ABOUT_HISTORY,
  CENTURY_ONE,
  FA_SITE,
  MILESTONES,
  PRESIDENTS,
  STRATEGIES,
  faMeta,
  section,
} from "@/lib/fa-home";

export const metadata = faMeta({
  title: section("about").th,
  description: ABOUT.lead,
  path: "/about",
});

// เกี่ยวกับสมาคมฯ — เนื้อหาจากหน้า "เกี่ยวกับสมาคมฯ" ของ fathailand.org ครบทุกส่วน:
// เกี่ยวกับสมาคมฯ · ปรัชญาการพัฒนา (ภูเขาน้ำแข็ง) · 12 กลยุทธ์ · ประวัติ · ศตวรรษที่ ๑ · ทำเนียบนายกสมาคม (ข้อความอยู่ที่ src/lib/fa-home.ts)
export default function AboutPage() {
  return (
    <>
      <PageHead id="about" />
      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:space-y-24 sm:px-6 sm:pt-16">
        {/* เกี่ยวกับสมาคมฯ */}
        <section className="grid gap-4 sm:gap-5 lg:grid-cols-12">
          <Reveal className={`${CARD} p-6 sm:p-10 lg:col-span-7`}>
            <Eyebrow>เกี่ยวกับสมาคมฯ</Eyebrow>
            <p
              className={`${h} mt-4 text-xl font-medium leading-relaxed text-[#0C3A5D] sm:text-2xl`}
            >
              {ABOUT.lead}
            </p>
            <p className="mt-5 leading-relaxed text-slate-600">
              {ABOUT.founding}
            </p>
          </Reveal>
          <Reveal delay={80} className="grid content-start gap-3 lg:col-span-5">
            {ABOUT.facts.map((f) => (
              <div
                key={f.k}
                className="rounded-3xl bg-white px-5 py-4 ring-1 ring-black/5"
              >
                <p className="text-xs text-slate-500">{f.k}</p>
                <p className="mt-0.5 font-semibold text-[#0C3A5D]">{f.v}</p>
              </div>
            ))}
          </Reveal>
        </section>

        {/* หมุดหมายสำคัญ */}
        <section>
          <Reveal>
            <Eyebrow>Milestones</Eyebrow>
            <h2
              className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
            >
              หมุดหมายสำคัญ
            </h2>
          </Reveal>
          <Reveal className="mt-8">
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MILESTONES.map((m) => (
                <li
                  key={m.year}
                  className="relative overflow-hidden rounded-3xl bg-white p-6 ring-1 ring-black/5"
                >
                  <span
                    aria-hidden
                    className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#9B8740]/10"
                  />
                  <p className={`${h} text-3xl font-semibold text-[#0C3A5D]`}>
                    {m.year}
                  </p>
                  <p className="text-xs font-medium text-[#7D6B2C]">
                    ค.ศ. {m.ce}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {m.text}
                  </p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* ปรัชญา Concept การพัฒนาฟุตบอลในประเทศ */}
        <section>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-12">
            <Reveal>
              <Eyebrow>Thai Football Iceberg</Eyebrow>
              <h2
                className={`${h} mt-3 text-3xl font-semibold leading-tight text-[#0C3A5D] sm:text-4xl`}
              >
                {ABOUT_CONCEPT.title}
              </h2>
              <p className="mt-5 leading-relaxed text-slate-600">
                {ABOUT_CONCEPT.intro}
              </p>
              <p className="mt-5 font-semibold text-[#0C3A5D]">
                {ABOUT_CONCEPT.principlesIntro}
              </p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {ABOUT_CONCEPT.principles.map((p, i) => (
                  <li
                    key={p.t}
                    className="rounded-3xl bg-white p-5 ring-1 ring-black/5"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0C3A5D] text-sm font-semibold text-white">
                      {i + 1}
                    </span>
                    <p
                      className={`${h} mt-3 text-lg font-medium text-[#0C3A5D]`}
                    >
                      {p.t}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {p.d}
                    </p>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={80}>
              <div className="overflow-hidden rounded-[2rem] bg-[#0C3A5D] shadow-[0_30px_60px_-36px_rgb(8_41_65/0.8)]">
                <Image
                  src={ABOUT_CONCEPT.image}
                  alt="Thai Football Iceberg — โมเดลการพัฒนาเทคนิคของสมาคมฯ ส่วนเหนือน้ำคือทีมชาติ ส่วนใต้น้ำคือการพัฒนาด้านเทคนิค"
                  width={838}
                  height={599}
                  sizes="(min-width: 1024px) 38rem, 100vw"
                  className="h-auto w-full"
                />
              </div>
            </Reveal>
          </div>
          <Reveal className="mt-10">
            <p className="font-semibold text-[#0C3A5D]">
              {ABOUT_CONCEPT.layersIntro}
            </p>
          </Reveal>
          <ol className="mt-4 grid gap-4 md:grid-cols-2">
            {ABOUT_CONCEPT.layers.map((l) => (
              <li key={l.label} className={`p-6 sm:p-8 ${CARD}`}>
                <span className="inline-flex rounded-full bg-[#9B8740]/15 px-3 py-1 text-xs font-semibold text-[#7D6B2C]">
                  {l.label}
                </span>
                <p
                  className={`${h} mt-3 text-xl font-medium leading-snug text-[#0C3A5D]`}
                >
                  {l.title}
                </p>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                  {l.text.map((t) => (
                    <p key={t.slice(0, 24)}>{t}</p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 12 กลยุทธ์ */}
        <section>
          <Reveal className="relative isolate overflow-hidden rounded-[2rem] bg-[#082941] p-7 text-white sm:rounded-[2.5rem] sm:p-12">
            <span
              aria-hidden
              className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#9B8740]/25 blur-3xl"
            />
            <Eyebrow dark>12 Strategies on Thai Football Development</Eyebrow>
            <h2 className={`${h} mt-3 text-3xl font-semibold sm:text-4xl`}>
              12 กลยุทธ์การพัฒนาฟุตบอลไทย
            </h2>
            <ol className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {STRATEGIES.map((s, i) => (
                <li
                  key={s.en}
                  className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 sm:p-5"
                >
                  <span
                    className={`${h} text-2xl font-semibold text-[#CDBB7E]`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="mt-2 font-semibold leading-snug">{s.th}</p>
                  <p className="mt-0.5 text-xs text-white/50">{s.en}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* ประวัติ */}
        <section className="grid gap-6 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow>History</Eyebrow>
            <h2
              className={`${h} mt-3 text-3xl font-semibold leading-tight text-[#0C3A5D] sm:text-4xl`}
            >
              {ABOUT_HISTORY.title}
            </h2>
          </Reveal>
          <Reveal
            delay={80}
            className={`space-y-4 p-6 leading-relaxed text-slate-700 sm:p-10 lg:col-span-8 ${CARD}`}
          >
            {ABOUT_HISTORY.paragraphs.map((t) => (
              <p key={t.slice(0, 24)}>{t}</p>
            ))}
          </Reveal>
        </section>

        {/* ศตวรรษที่ ๑ */}
        <section id="century" className="scroll-mt-24">
          <Reveal>
            <Eyebrow>Century I</Eyebrow>
            <h2
              className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
            >
              {CENTURY_ONE.title}
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:gap-5 lg:grid-cols-12">
            <Reveal className="lg:col-span-7">
              <figure className={`overflow-hidden ${CARD}`}>
                <Image
                  src={CENTURY_ONE.image}
                  alt="ทีมชาติสยามชุดแรก พ.ศ. 2458"
                  width={740}
                  height={436}
                  sizes="(min-width: 1024px) 44rem, 100vw"
                  className="h-auto w-full grayscale"
                />
                <figcaption className="px-6 py-4 text-sm text-slate-500">
                  ทีมชาติสยามชุดแรก — คณะฟุตบอลสยาม พ.ศ. 2458
                </figcaption>
              </figure>
            </Reveal>
            <Reveal delay={80} className={`p-6 sm:p-8 lg:col-span-5 ${CARD}`}>
              <p className="leading-relaxed text-slate-700">
                {CENTURY_ONE.intro}
              </p>
              <dl className="mt-5 space-y-3">
                {CENTURY_ONE.firstTeam.map((g) => (
                  <div key={g.pos}>
                    <dt className="text-xs font-semibold text-[#7D6B2C]">
                      {g.pos}
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1.5">
                      {g.names.map((n) => (
                        <span
                          key={n}
                          className="rounded-full bg-[#F6F4EE] px-3 py-1 text-sm text-[#0C3A5D]"
                        >
                          {n}
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
          <Reveal
            className={`mt-4 columns-1 gap-10 space-y-4 p-6 leading-relaxed text-slate-700 sm:mt-5 sm:p-10 lg:columns-2 ${CARD}`}
          >
            {CENTURY_ONE.paragraphs.map((t) => (
              <p key={t.slice(0, 24)} className="break-inside-avoid">
                {t}
              </p>
            ))}
          </Reveal>
        </section>

        {/* ทำเนียบนายกสมาคม */}
        <section>
          <Reveal>
            <Eyebrow>Presidents</Eyebrow>
            <h2
              className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
            >
              ทำเนียบนายกสมาคมฟุตบอลแห่งประเทศไทย
            </h2>
          </Reveal>
          <Reveal className="mt-8">
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PRESIDENTS.map((p, i) => {
                const now = i === PRESIDENTS.length - 1;
                return (
                  <li
                    key={p.name}
                    className={`flex items-center gap-4 rounded-3xl p-4 sm:p-5 ${now ? "bg-[#0C3A5D] text-white" : "bg-white ring-1 ring-black/5"}`}
                  >
                    <span
                      className={`flex h-11 w-11 flex-none items-center justify-center rounded-full text-sm font-semibold ${now ? "bg-[#9B8740] text-[#051A2B]" : "bg-[#F6F4EE] text-[#0C3A5D]"}`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`${h} block font-medium leading-snug ${now ? "text-white" : "text-[#0C3A5D]"}`}
                      >
                        {p.name}
                      </span>
                      {p.note && (
                        <span
                          className={`block text-xs ${now ? "text-white/70" : "text-slate-500"}`}
                        >
                          ({p.note})
                        </span>
                      )}
                      <span
                        className={`mt-0.5 block text-xs font-medium ${now ? "text-[#CDBB7E]" : "text-[#7D6B2C]"}`}
                      >
                        พ.ศ. {p.term}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Reveal>
          <Reveal className="mt-8 flex flex-wrap gap-3">
            <Link href="/organization" className={BTN_GOLD}>
              สภากรรมการชุดปัจจุบัน <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={`${FA_SITE}/about?language=th`}
              target="_blank"
              rel="noopener noreferrer"
              className={BTN_SOFT}
            >
              ต้นฉบับที่ fathailand.org <ArrowUpRight className="h-4 w-4" />
            </a>
          </Reveal>
        </section>
      </div>
      <PageNav id="about" />
    </>
  );
}
