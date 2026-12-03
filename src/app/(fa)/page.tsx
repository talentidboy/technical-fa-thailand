import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { BTN_GLASS, BTN_GOLD, CARD, CARD_HOVER, Eyebrow, MemberCard, NewsCard, SectionHead, h, type NewsCardItem } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { COVER_URL } from "@/lib/brand";
import { publicDb } from "@/lib/cached-db";
import { newsDate } from "@/lib/news";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";
import { CS_TEAMS } from "@/lib/changsuek";
import { CREST, FixtureRow } from "@/components/changsuek/CsUi";
import {
  ABOUT,
  BOARD,
  BOARD_TERM,
  CENTURY_ONE,
  DOCUMENTS,
  FA_FEATURED,
  FIFA_FOCUS,
  FIFA_TEXT,
  HERO,
  HOUSE_OF_THAI_FOOTBALL,
  MILESTONES,
  SPONSORS,
  THAI_LEAGUE_URL,
  faMeta,
  faNewsDate,
} from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ข่าวสาร ชุดแข่งขันทีมชาติไทย ฟีฟ่าคองเกรส ประวัติสมาคมฯ สภากรรมการ เอกสาร และการติดต่อ",
  path: "/",
});

// ข่าวอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

// ลิงก์ด่วนใต้ไฮไลต์ — ฝ่ายเทคนิคมีแค่ทางเข้าหลัก ไม่ลิงก์หมวดย่อย
const QUICK_LINKS = [
  { label: "ลีก-การแข่งขัน", href: THAI_LEAGUE_URL, external: true },
  { label: "ฝ่ายเทคนิค", href: "/technical" },
  { label: "สภากรรมการ", href: "/organization" },
  { label: "เอกสารดาวน์โหลด", href: "/documents" },
  { label: "ติดต่อสมาคมฯ", href: "/contact" },
];

// หน้าแรก FA Thailand (สมาคมฯ หลัก)
// เนื้อหา: ไฟล์ร่างของผู้ใช้ + เว็บไซต์ทางการ fathailand.org (ข่าวเด่น · ประวัติ · สภากรรมการ — ข้อความอยู่ที่ src/lib/fa-home.ts / fa-articles.ts) + ข่าวในระบบจริง · ข่าวทุกข่าวอ่านในเว็บเรา
// ไม่แสดงหมวดย่อยของฝ่ายเทคนิค — มีแค่ทางเข้า /technical · ไม่มีหมวดการแข่งขัน (ลีกไปเว็บไทยลีก)
// ดีไซน์: โทนมนแบบหน้าแรกฝ่ายเทคนิค — การ์ดมุมโค้งใหญ่ ปุ่มแคปซูล หัวข้อตัวตรง · สีกรมท่า #0C3A5D · ขาว · ทอง #9B8740
export default async function FaThailandHome() {
  const own = await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, tag: true, imageUrl: true, createdAt: true } });
  // ข่าวในระบบ + ข่าวจาก fathailand.org เรียงตามวันที่ล่าสุด
  const news: NewsCardItem[] = [
    ...own.map((a) => ({ key: `n${a.id}`, ts: a.createdAt.getTime(), title: a.title, date: newsDate(a.createdAt), image: a.imageUrl, href: `/news/${a.id}`, external: false, tag: a.tag })),
    ...FA_ARTICLES.map((n) => ({ key: n.id, ts: new Date(`${n.date}T12:00:00+07:00`).getTime(), title: n.title, date: faNewsDate(n.date), image: n.thumb, href: faArticleHref(n.id), external: false })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 6);
  const [lead, ...side] = FA_FEATURED;
  const president = BOARD[0].members[0];
  // ช้างศึก: ผลล่าสุด / นัดถัดไปของทีมชาติชุดใหญ่ (ชาย)
  const men = CS_TEAMS.find((t) => t.key === "men")!;
  const today = new Date().toISOString().slice(0, 10);
  const lastResult = men.fixtures.filter((f) => f.score).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0];
  const nextMatch = men.fixtures.filter((f) => !f.score && (!f.date || f.date >= today)).sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"))[0];
  const vicePresidents = BOARD[1].members.filter((m) => m.role === "อุปนายก");

  return (
    <div className="pb-6">
      {/* ===== ส่วนบน: ภาพอาคารเต็มจอ · ขอบล่างโค้ง (แบบหน้าแรกฝ่ายเทคนิค) ===== */}
      <section className="relative isolate flex min-h-[86svh] overflow-hidden rounded-b-[2.5rem] bg-[#082941] text-white sm:rounded-b-[3.5rem] lg:min-h-[92svh]">
        <Image src={COVER_URL} alt="อาคาร House of Thai Football สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="100vw" className={`-z-30 object-cover object-[68%_40%] ${fx.kenburns}`} />
        <div className="absolute inset-0 -z-20 bg-linear-to-r from-[#082941] via-[#082941]/70 to-[#082941]/10" />
        <div className="absolute inset-0 -z-20 bg-linear-to-t from-[#082941] via-[#082941]/20 via-45% to-[#082941]/40" />
        <div className="absolute -bottom-48 -left-32 -z-10 h-120 w-120 rounded-full bg-[#9B8740]/25 blur-3xl sm:h-160 sm:w-160" />

        <div className="mx-auto flex w-full max-w-7xl flex-col justify-end px-4 pb-10 pt-24 sm:px-6 sm:pb-14 lg:pb-16">
          <p className={`${fx.rise} flex items-center gap-3 text-[13px] font-medium text-white/75 sm:text-sm`} style={{ animationDelay: "40ms" }}>
            <span className="h-px w-8 flex-none bg-[#CDBB7E] sm:w-12" />
            {HERO.eyebrow}
          </p>
          <h1 className={`${h} mt-5 text-[2.6rem] font-semibold leading-[1.02] tracking-tight sm:text-7xl xl:text-[6.5rem]`}>
            <span className={`${fx.rise} block`} style={{ animationDelay: "100ms" }}>
              สมาคมกีฬาฟุตบอล
            </span>
            <span className={`${fx.rise} block text-[#CDBB7E]`} style={{ animationDelay: "160ms" }}>
              แห่งประเทศไทย
            </span>
          </h1>
          <p className={`${h} ${fx.rise} mt-3 text-lg font-medium text-white/80 sm:text-2xl`} style={{ animationDelay: "200ms" }}>
            ในพระบรมราชูปถัมภ์
          </p>

          <div className={`${fx.rise} mt-8 grid gap-8 border-t border-white/15 pt-6 sm:mt-10 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end`} style={{ animationDelay: "240ms" }}>
            <div>
              <p className="max-w-xl leading-relaxed text-white/80">{HERO.lead}</p>
              <div className="mt-6 flex flex-wrap gap-2.5 sm:gap-3">
                <a href="#news" className={BTN_GOLD}>
                  ข่าวสารล่าสุด <ArrowDown className="h-4 w-4" />
                </a>
                <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className={BTN_GLASS}>
                  ลีก-การแข่งขัน <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-2 sm:gap-3">
              {HERO.facts.map((f) => (
                <div key={f.l} className="flex flex-col-reverse justify-end rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-md sm:p-4 lg:w-44">
                  <dt className="mt-1 text-[11px] leading-snug text-white/70 sm:text-xs">{f.l}</dt>
                  <dd className={`${h} whitespace-nowrap text-lg font-semibold text-[#CDBB7E] sm:text-2xl`}>{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ===== ไฮไลต์: ข่าวเด่นจากเว็บไซต์ทางการ + ลิงก์ด่วน ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <SectionHead id="highlights" />
        </Reveal>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-3 lg:grid-rows-2">
          <Reveal className="lg:col-span-2 lg:row-span-2">
            <Link href={lead.href} className="group relative isolate flex h-full min-h-96 flex-col justify-end overflow-hidden rounded-3xl bg-[#0C3A5D] p-6 text-white shadow-[0_30px_60px_-36px_rgb(8_41_65/0.8)] sm:min-h-[32rem] sm:p-9">
              <Image src={lead.image} alt="" fill sizes="(min-width: 1024px) 52rem, 100vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#082941] via-[#082941]/55 to-transparent" />
              <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/80">
                <span className="rounded-full bg-[#9B8740] px-3 py-1 font-semibold text-[#051A2B]">ข่าวเด่น</span>
                {faNewsDate(lead.date)}
              </p>
              <h3 className={`${h} mt-3 max-w-2xl text-2xl font-semibold leading-snug sm:text-[2.1rem]`}>{lead.title}</h3>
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
        <Reveal className="mt-5 flex flex-wrap items-center gap-2 rounded-3xl bg-[#0C3A5D] p-3 sm:p-4">
          <span className="px-3 text-sm font-medium text-[#CDBB7E]">ลิงก์ด่วน</span>
          {QUICK_LINKS.map((q) => (
            <a
              key={q.label}
              href={q.href}
              {...(q.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white hover:text-[#0C3A5D]"
            >
              {q.label}
              {q.external ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
            </a>
          ))}
        </Reveal>
      </section>

      {/* ===== ช้างศึก: ทีมชาติไทยทุกชุด ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <div className="relative isolate grid gap-8 overflow-hidden rounded-[2rem] bg-[#082941] p-7 text-white sm:rounded-[2.5rem] sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center">
            <span aria-hidden className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#D21F3C]/25 blur-3xl" />
            <Image src={CREST} alt="" aria-hidden width={487} height={640} className="absolute -bottom-10 right-6 -z-10 w-40 rotate-6 opacity-15 lg:hidden" />
            <div>
              <Eyebrow dark>Changsuek · Thailand National Teams</Eyebrow>
              <h2 className={`${h} mt-3 text-4xl font-semibold leading-tight sm:text-6xl`}>ช้างศึก</h2>
              <p className="mt-3 max-w-xl leading-relaxed text-white/75">ทีมชาติไทยทุกชุด — รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน ข่าว และทำเนียบหัวหน้าผู้ฝึกสอนตั้งแต่ พ.ศ. 2499</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {CS_TEAMS.slice(0, 8).map((t) => (
                  <Link key={t.slug} href={`/chang-suek/${t.slug}`} className="inline-flex min-h-10 items-center rounded-full bg-white/10 px-4 text-sm font-medium ring-1 ring-white/15 transition-colors hover:bg-white hover:text-[#0C3A5D]">
                    {t.short}
                  </Link>
                ))}
              </div>
              <Link href="/chang-suek" className={`${BTN_GOLD} mt-7`}>
                เข้าสู่หน้าช้างศึก <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="space-y-3 text-[#0A2033]">
              <Image src={CREST} alt="ตราทีมชาติไทย ช้างศึก" width={487} height={640} className="mx-auto hidden w-36 drop-shadow-2xl lg:block" />
              {nextMatch && (
                <div>
                  <p className="mb-2 text-xs font-medium text-[#CDBB7E]">นัดถัดไป · ชุดใหญ่</p>
                  <ul>
                    <FixtureRow f={nextMatch} />
                  </ul>
                </div>
              )}
              {lastResult && (
                <div>
                  <p className="mb-2 text-xs font-medium text-[#CDBB7E]">ผลล่าสุด · ชุดใหญ่</p>
                  <ul>
                    <FixtureRow f={lastResult} />
                  </ul>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===== ข่าวสาร: ข่าวในระบบ + ข่าวจาก fathailand.org ===== */}
      <section id="news" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <SectionHead id="news" title="ข่าวสารล่าสุด" />
        </Reveal>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {news.map((n, i) => (
            <Reveal key={n.key} delay={(i % 3) * 80} className="h-full">
              <NewsCard n={n} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===== House of Thai Football (Special Event จากหน้าแรก fathailand.org) ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <div className="grid overflow-hidden rounded-[2rem] bg-[#082941] text-white shadow-[0_30px_60px_-36px_rgb(8_41_65/0.8)] sm:rounded-[2.5rem] lg:grid-cols-2">
            <div className="relative min-h-64 sm:min-h-80">
              <Image src={HOUSE_OF_THAI_FOOTBALL.image} alt="อาคาร House of Thai Football" fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-12">
              <Eyebrow dark>Special Event</Eyebrow>
              <p className={`${h} mt-3 text-3xl font-semibold leading-tight sm:text-4xl`}>{HOUSE_OF_THAI_FOOTBALL.title}</p>
              <p className="mt-1 text-white/70">{HOUSE_OF_THAI_FOOTBALL.sub}</p>
              <p className="mt-5 leading-relaxed text-white/80">{HOUSE_OF_THAI_FOOTBALL.text}</p>
              <Link href={HOUSE_OF_THAI_FOOTBALL.href} className={`${BTN_GOLD} mt-7 self-start`}>
                อ่านต่อ <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===== ชุดแข่งขัน: แบนเนอร์แคมเปญ ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <SectionHead id="jersey" />
        </Reveal>
        <Reveal className="mt-8 sm:mt-10">
          <Link href="/jersey" className="group relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-3xl bg-[#0C3A5D] p-7 text-white shadow-[0_30px_60px_-36px_rgb(8_41_65/0.8)] sm:min-h-80 sm:p-10">
            <span aria-hidden className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#9B8740]/30 blur-3xl" />
            <span aria-hidden className="absolute -bottom-32 left-1/3 -z-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
            <span aria-hidden className={`${h} absolute -right-3 top-4 -z-10 text-7xl font-semibold leading-none text-white/10 sm:text-9xl lg:text-[10rem]`}>Thailand</span>
            <Eyebrow dark>ทีมชาติไทย · ช้างศึก</Eyebrow>
            <p className={`${h} mt-3 max-w-2xl text-3xl font-semibold leading-tight sm:text-5xl`}>แคมเปญชุดแข่งขันทีมชาติไทย</p>
            <p className="mt-3 text-sm text-white/65">ภาพแบนเนอร์แคมเปญ — เร็วๆ นี้</p>
            <span className={`${BTN_GLASS} mt-6 self-start`}>
              ดูแคมเปญ <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </Reveal>
      </section>

      {/* ===== FIFA Congress ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <div className="relative isolate grid gap-10 overflow-hidden rounded-[2rem] bg-[#082941] p-7 text-white sm:rounded-[2.5rem] sm:p-12 lg:grid-cols-2 lg:items-center lg:p-14">
            <span aria-hidden className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#9B8740]/20 blur-3xl" />
            <div>
              <Eyebrow dark>FIFA Congress • International Relations</Eyebrow>
              <h2 className={`${h} mt-3 text-3xl font-semibold leading-tight sm:text-4xl`}>ฟีฟ่าคองเกรส (FIFA Congress) และความร่วมมือระดับนานาชาติ</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-white/75">{FIFA_TEXT}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/fifa-congress" className={BTN_GOLD}>
                  รายละเอียด <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-sm text-white/50">รายงานฉบับเต็ม — เร็วๆ นี้</span>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {FIFA_FOCUS.map((f, i) => (
                <li key={f.en} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 sm:p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#9B8740]/20 text-sm font-semibold text-[#CDBB7E]">{i + 1}</span>
                  <p className="mt-4 font-semibold leading-snug">{f.th}</p>
                  <p className="mt-0.5 text-xs text-white/50">{f.en}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* ===== เกี่ยวกับสมาคม: ข้อมูลจาก fathailand.org + หมุดหมายสำคัญ ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <SectionHead id="about" />
        </Reveal>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-12">
          <Reveal className={`${CARD} p-6 sm:p-8 lg:col-span-7`}>
            <p className="text-lg leading-relaxed text-slate-700">{ABOUT.lead}</p>
            <dl className="mt-6 grid gap-2 sm:grid-cols-2">
              {ABOUT.facts.slice(0, 4).map((f) => (
                <div key={f.k} className="rounded-2xl bg-[#F6F4EE] px-4 py-3">
                  <dt className="text-xs text-slate-500">{f.k}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#0C3A5D]">{f.v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={80} className="lg:col-span-5">
            <Link href="/about#century" className={`group flex h-full flex-col overflow-hidden ${CARD} ${CARD_HOVER}`}>
              <div className="relative aspect-video overflow-hidden bg-[#0C3A5D]">
                <Image src={CENTURY_ONE.image} alt="ทีมชาติสยามชุดแรก พ.ศ. 2458" fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover grayscale transition-transform duration-700 group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-medium text-[#7D6B2C]">พ.ศ. 2458 · ทีมชาติสยามชุดแรก</p>
                <p className={`${h} mt-1 text-xl font-medium leading-snug text-[#0C3A5D]`}>ย้อนรอยกว่า 110 ปี จากคณะฟุตบอลสยามสู่สมาคมฯ ในวันนี้</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-[#7D6B2C]">
                  อ่านประวัติสมาคมฯ <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>
        <Reveal className="mt-4 sm:mt-5">
          <ol className="flex snap-x gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-7 lg:overflow-visible lg:pb-0">
            {MILESTONES.map((m) => (
              <li key={m.year} className="w-56 flex-none snap-start rounded-3xl bg-white p-5 ring-1 ring-black/5 lg:w-auto lg:p-4">
                <p className={`${h} text-2xl font-semibold text-[#0C3A5D]`}>{m.year}</p>
                <p className="text-xs font-medium text-[#7D6B2C]">ค.ศ. {m.ce}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* ===== สภากรรมการ: นายกสมาคม + อุปนายก (ทั้งหมดที่ /organization) ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <SectionHead id="organization" title={`สภากรรมการ วาระ ${BOARD_TERM}`} />
        </Reveal>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <MemberCard m={president} big />
          </Reveal>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:col-span-7">
            {vicePresidents.map((m, i) => (
              <Reveal key={m.name} delay={(i % 3) * 70} className="h-full">
                <MemberCard m={m} />
              </Reveal>
            ))}
            <Reveal delay={140} className="h-full">
              <Link href="/organization" className="group flex h-full min-h-40 flex-col justify-between rounded-3xl bg-[#0C3A5D] p-5 text-white transition-colors hover:bg-[#082941]">
                <p className="text-sm text-white/70">และกรรมการกลาง เลขาธิการ คณะกรรมการวินัย</p>
                <span className={`${h} inline-flex items-center gap-2 text-lg font-medium`}>
                  ดูทั้งหมด <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== เอกสาร ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24">
        <Reveal>
          <SectionHead id="documents" />
        </Reveal>
        <ul className="mt-8 grid gap-3 sm:mt-10 md:grid-cols-2">
          {DOCUMENTS.map((d) => (
            <li key={d.code} className={`flex items-center gap-4 p-4 sm:p-5 ${CARD}`}>
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-[#0C3A5D] text-[#CDBB7E]">
                <FileText className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-[#7D6B2C]">{d.type}</span>
                <span className="block text-sm font-semibold leading-snug text-[#0C3A5D]">{d.title}</span>
              </span>
              <span className="flex-none rounded-full bg-[#F6F4EE] px-3 py-1 text-xs font-medium text-slate-500">เร็วๆ นี้</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== ผู้สนับสนุนอย่างเป็นทางการ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <Reveal>
          <SectionHead id="sponsors" />
        </Reveal>
        <Reveal className="mt-8 sm:mt-10">
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
            {SPONSORS.map((s) => (
              <li key={s.name} className="relative aspect-16/7 overflow-hidden rounded-2xl ring-1 ring-black/5 transition-transform duration-300 hover:-translate-y-1">
                <Image src={s.logo} alt={s.name} fill sizes="(min-width: 768px) 15rem, 50vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </Reveal>
      </section>
    </div>
  );
}
