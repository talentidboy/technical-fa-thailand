import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { nextOf, resultsOf, thDate } from "@/components/changsuek/CsUi";
import { COVER_URL } from "@/lib/brand";
import { publicDb } from "@/lib/cached-db";
import { newsDate } from "@/lib/news";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";
import { CS_TEAMS, type CsFixture, type CsTeam } from "@/lib/changsuek";
import { ABOUT, BOARD, BOARD_TERM, CENTURY_ONE, FA_FEATURED, MILESTONES, SPONSORS, THAI_LEAGUE_URL, faMeta, faNewsDate } from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์: ข่าวสาร ทีมชาติไทยทุกชุด ประวัติสมาคมฯ สภากรรมการ ผู้สนับสนุน และการติดต่อ",
  path: "/",
});

// ข่าวอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

// หน้าแรก FA Thailand — แนวหน้าเว็บสหพันธ์ฟุตบอล: ข่าวนำ ภาพจริง พื้นสีเรียบ เส้นคั่นบาง
// ไม่ใช้: วงแสงเบลอ แถบตัวเลขกระจก หัวข้อภาษาอังกฤษเหนือทุกหัวข้อ การ์ดเงาซ้ำทั้งหน้า ป้าย "เร็วๆ นี้" การ์ดเลขลำดับ ภาพจางทุกการ์ดตอนเลื่อน
// การเคลื่อนไหว: ข้อความส่วนบนเลื่อนขึ้นครั้งเดียวตอนเปิดหน้า · ตัวเลข 2459 ในส่วนประวัติ · ภาพซูม 1.03 และเส้นใต้ลากเมื่อชี้
// สี: กรมท่า #0C3A5D · ขาว · ทอง #9B8740 (บนพื้นขาว #7D6B2C · บนพื้นกรมท่า #CDBB7E)

const BTN = "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold transition-[background-color,color,transform] duration-200 active:scale-[0.97]";
const BTN_GOLD = `${BTN} bg-[#9B8740] text-[#051A2B] hover:bg-[#B19C55]`;
const BTN_LINE = `${BTN} text-white ring-1 ring-white/40 hover:bg-white hover:text-[#0C3A5D]`;
const WRAP = "mx-auto max-w-7xl px-4 sm:px-6";
const ZOOM = "object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]";

// ทางลัดใต้ส่วนบน — ฝ่ายเทคนิคมีแค่ทางเข้าหลัก ไม่ลิงก์หมวดย่อย
const QUICK_LINKS = [
  { label: "ลีก-การแข่งขัน", href: THAI_LEAGUE_URL, external: true },
  { label: "ฝ่ายเทคนิค", href: "/technical" },
  { label: "สภากรรมการ", href: "/organization" },
  { label: "เอกสารดาวน์โหลด", href: "/documents" },
  { label: "ติดต่อสมาคมฯ", href: "/contact" },
];

type NewsItem = { key: string; ts: number; title: string; date: string; image: string | null; href: string; tag?: string | null };

// หัวข้อแต่ละส่วน: ชื่อหัวข้อ + ลิงก์ข้อความไปหน้าของหมวด บนเส้นคั่นบาง
function Head({ title, href, more, light = false }: { title: string; href: string; more: string; light?: boolean }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b pb-4 ${light ? "border-white/15" : "border-[#0C3A5D]/15"}`}>
      <h2 className={`${h} text-[2rem] font-semibold leading-tight sm:text-[2.75rem] ${light ? "text-white" : "text-[#0C3A5D]"}`}>{title}</h2>
      <Link href={href} className={`${fx.uline} inline-flex min-h-11 items-center text-sm font-semibold ${light ? "text-[#CDBB7E]" : "text-[#7D6B2C]"}`}>
        {more}
      </Link>
    </div>
  );
}

// ภาพข่าว (ไม่มีภาพ: โลโก้สมาคมฯ บนพื้นกรมท่า)
function NewsImage({ src, sizes, priority = false }: { src: string | null; sizes: string; priority?: boolean }) {
  return src ? (
    <Image src={src} alt="" fill sizes={sizes} priority={priority} className={ZOOM} />
  ) : (
    <span className="absolute inset-0 flex items-center justify-center">
      <BrandLogo tone="white" className="h-1/3 opacity-60" />
    </span>
  );
}

// ผลล่าสุด / นัดถัดไป ของทีมชาติ (บรรทัดเดียว ไม่มีการ์ด)
function MatchLine({ label, f }: { label: string; f: CsFixture }) {
  const score = f.score?.split(" ")[0];
  const res = f.result === "W" ? "ชนะ" : f.result === "D" ? "เสมอ" : f.result === "L" ? "แพ้" : null;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
      <div className="min-w-0">
        <p className="text-xs text-[#CDBB7E]">
          {label} · {thDate(f.date)}
        </p>
        <p className={`${h} mt-1 truncate text-xl font-semibold sm:text-2xl`}>
          {f.home} <span className="font-normal text-white/45">พบ</span> {f.away}
        </p>
        <p className="mt-0.5 truncate text-xs text-white/50">{f.comp}</p>
      </div>
      {score && (
        <div className="text-right">
          <p className={`${h} text-3xl font-semibold tabular-nums sm:text-4xl`}>{score}</p>
          {res && <p className={`text-xs font-semibold ${f.result === "W" ? "text-emerald-300" : f.result === "L" ? "text-[#FF8A9A]" : "text-white/60"}`}>{res}</p>}
        </div>
      )}
    </li>
  );
}

const isWomen = (t: CsTeam) => /หญิง/.test(t.group + t.short);

export default async function FaThailandHome() {
  const own = await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, tag: true, imageUrl: true, createdAt: true } });
  // ข่าวในระบบ + ข่าวทางการของสมาคมฯ เรียงตามวันที่ล่าสุด
  const news: NewsItem[] = [
    ...own.map((a) => ({ key: `n${a.id}`, ts: a.createdAt.getTime(), title: a.title, date: newsDate(a.createdAt), image: a.imageUrl, href: `/news/${a.id}`, tag: a.tag })),
    ...FA_ARTICLES.map((n) => ({ key: n.id, ts: new Date(`${n.date}T12:00:00+07:00`).getTime(), title: n.title, date: faNewsDate(n.date), image: n.thumb, href: faArticleHref(n.id) })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 6);
  const [top, ...rest] = news;

  // ช้างศึก: ผลล่าสุด / นัดถัดไปของชุดใหญ่ชาย · ภาพทีมชาติจากข่าวทางการ
  const men = CS_TEAMS.find((t) => t.key === "men")!;
  const today = new Date().toISOString().slice(0, 10);
  const lastResult = resultsOf(men)[0];
  const nextMatch = nextOf(men, today)[0];
  const teamPhoto = FA_ARTICLES.find((a) => a.id === "2EqgF")?.cover?.src ?? null;
  const teamGroups = [
    { label: "ทีมชาติชาย", teams: CS_TEAMS.filter((t) => !isWomen(t)) },
    { label: "ทีมชาติหญิง", teams: CS_TEAMS.filter(isWomen) },
  ];

  const president = BOARD[0].members[0];
  const vicePresidents = BOARD[1].members.filter((m) => m.role === "อุปนายก");

  return (
    <div>
      {/* ===== ส่วนบน: ชื่อสมาคมฯ บนพื้นกรมท่าเรียบ | ภาพอาคาร House of Thai Football ===== */}
      <section className="bg-[#0C3A5D] text-white">
        <div className="grid lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="relative aspect-4/3 sm:aspect-video lg:order-last lg:aspect-auto">
            <Image src={COVER_URL} alt="อาคาร House of Thai Football ที่ทำการสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="(min-width: 1024px) 56vw, 100vw" className="object-cover object-[68%_40%]" />
          </div>
          <div className="flex flex-col justify-end px-4 py-12 sm:px-6 sm:py-16 lg:py-20 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-12">
            <h1 className={`${h} ${fx.rise} text-[2.6rem] font-semibold leading-[1.06] sm:text-6xl lg:text-[3.4rem] xl:text-6xl`}>
              สมาคมกีฬาฟุตบอล
              <br />
              แห่งประเทศไทย
            </h1>
            <p className={`${h} ${fx.rise} mt-3 text-xl text-[#CDBB7E] sm:text-2xl`} style={{ animationDelay: "70ms" }}>
              ในพระบรมราชูปถัมภ์
            </p>
            <p className={`${fx.rise} mt-6 max-w-lg leading-relaxed text-white/80`} style={{ animationDelay: "140ms" }}>
              ดูแลฟุตบอล ฟุตซอล และฟุตบอลชายหาดของประเทศไทย และส่งทีมชาติไทยทุกชุดลงแข่งขันระดับนานาชาติ ก่อตั้งเมื่อ 25 เมษายน พ.ศ. 2459 และเป็นสมาชิกฟีฟ่าตั้งแต่ พ.ศ. 2468
            </p>
            <div className={`${fx.rise} mt-8 flex flex-wrap gap-3`} style={{ animationDelay: "210ms" }}>
              <a href="#news" className={BTN_GOLD}>
                อ่านข่าวสมาคมฯ
              </a>
              <Link href="/chang-suek" className={BTN_LINE}>
                ทีมชาติไทย ช้างศึก
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== ทางลัด ===== */}
      <nav aria-label="ทางลัด" className="border-b border-[#0C3A5D]/10 bg-white">
        <ul className={`${WRAP} flex flex-wrap items-center gap-x-8 gap-y-1 py-3`}>
          {QUICK_LINKS.map((q) => (
            <li key={q.label}>
              <a
                href={q.href}
                {...(q.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`${fx.uline} inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#0C3A5D]`}
              >
                {q.label}
                {q.external && (
                  <>
                    <ArrowUpRight aria-hidden className="h-3.5 w-3.5 text-[#7D6B2C]" />
                    <span className="sr-only">(เปิดเว็บไทยลีก)</span>
                  </>
                )}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* ===== ข่าวล่าสุด: ข่าวนำภาพใหญ่ + รายการข่าว ===== */}
      {top && (
        <section id="news" className="scroll-mt-20 py-16 sm:py-24">
          <div className={WRAP}>
            <Head title="ข่าวล่าสุด" href="/news" more="ข่าวทั้งหมด" />
            <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
              <Link href={top.href} className="group block lg:col-span-7">
                <span className="relative block aspect-16/10 overflow-hidden rounded-2xl bg-[#0C3A5D]">
                  <NewsImage src={top.image} sizes="(min-width: 1024px) 44rem, 100vw" priority />
                </span>
                <span className="mt-5 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
                  {top.tag && <span className="font-semibold text-[#7D6B2C]">{top.tag}</span>}
                  {top.date}
                </span>
                <span className={`${h} mt-2 block text-2xl font-semibold leading-snug text-[#0C3A5D] sm:text-[2rem]`}>
                  <span className={fx.ulineIn}>{top.title}</span>
                </span>
              </Link>
              <ul className="divide-y divide-[#0C3A5D]/10 border-y border-[#0C3A5D]/10 lg:col-span-5 lg:border-t-0 lg:[&>li:first-child>a]:pt-0">
                {rest.map((n) => (
                  <li key={n.key}>
                    <Link href={n.href} className="group grid grid-cols-[minmax(0,1fr)_7rem] items-start gap-4 py-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                      <span>
                        <span className="block text-xs text-slate-500">
                          {n.tag && <span className="mr-2 font-semibold text-[#7D6B2C]">{n.tag}</span>}
                          {n.date}
                        </span>
                        <span className={`${h} mt-1 line-clamp-3 block font-medium leading-snug text-[#0A2033]`}>
                          <span className={fx.ulineIn}>{n.title}</span>
                        </span>
                      </span>
                      <span className="relative block aspect-4/3 overflow-hidden rounded-xl bg-[#0C3A5D]">
                        <NewsImage src={n.image} sizes="9rem" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ===== ช้างศึก: แถบสีกรมท่าเข้ม ภาพทีมชาติ + ผลล่าสุด/นัดถัดไป + เลือกชุด ===== */}
      <section className="bg-[#082941] py-16 text-white sm:py-24">
        <div className={`${WRAP} grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14`}>
          {teamPhoto && (
            <Link href="/chang-suek/men" className="group relative block aspect-4/3 overflow-hidden rounded-2xl bg-[#0C3A5D] lg:col-span-6" aria-label="ทีมชาติไทย ชุดใหญ่ชาย">
              <Image src={teamPhoto} alt="นักเตะทีมชาติไทยชุดใหญ่ฉลองประตู" fill sizes="(min-width: 1024px) 38rem, 100vw" className={ZOOM} />
            </Link>
          )}
          <div className={teamPhoto ? "lg:col-span-6" : "lg:col-span-12"}>
            <h2 className={`${h} text-4xl font-semibold leading-tight sm:text-5xl`}>ทีมชาติไทย ช้างศึก</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-white/75">
              รายชื่อนักเตะ ทีมงาน โปรแกรมและผลการแข่งขันของทีมชาติไทย {CS_TEAMS.length} ชุด ทั้งฟุตบอลชาย ฟุตบอลหญิง ฟุตซอล และฟุตบอลชายหาด
            </p>
            {(lastResult || nextMatch) && (
              <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {lastResult && <MatchLine label="ผลล่าสุด ชุดใหญ่ชาย" f={lastResult} />}
                {nextMatch && <MatchLine label="นัดถัดไป ชุดใหญ่ชาย" f={nextMatch} />}
              </ul>
            )}
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {teamGroups.map((g) => (
                <div key={g.label}>
                  <p className="text-xs text-white/50">{g.label}</p>
                  <ul className="mt-1 flex flex-wrap gap-x-5">
                    {g.teams.map((t) => (
                      <li key={t.slug}>
                        <Link href={`/chang-suek/${t.slug}`} className={`${fx.uline} inline-flex min-h-11 items-center text-sm font-medium text-white/90 hover:text-white`}>
                          {t.short}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link href="/chang-suek" className={`${BTN_GOLD} mt-8`}>
              เข้าสู่หน้าช้างศึก
            </Link>
          </div>
        </div>
      </section>

      {/* ===== เรื่องเด่นของสมาคมฯ (ข่าวทางการ) ===== */}
      <section className="py-16 sm:py-24">
        <div className={WRAP}>
          <Head title="เรื่องเด่นของสมาคมฯ" href="/highlights" more="ดูทั้งหมด" />
          <ul className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
            {FA_FEATURED.map((n) => (
              <li key={n.id}>
                <Link href={n.href} className="group block">
                  <span className="relative block aspect-4/3 overflow-hidden rounded-2xl bg-[#0C3A5D]">
                    <Image src={n.image} alt="" fill sizes="(min-width: 768px) 26rem, 100vw" className={ZOOM} />
                  </span>
                  <span className="mt-4 block text-xs text-slate-500">{faNewsDate(n.date)}</span>
                  <span className={`${h} mt-1 line-clamp-3 block text-lg font-medium leading-snug text-[#0A2033]`}>
                    <span className={fx.ulineIn}>{n.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== ประวัติสมาคมฯ: ปีก่อตั้งตัวใหญ่ + ภาพทีมชาติสยามชุดแรก + หมุดหมายสำคัญ ===== */}
      <section className="bg-white py-16 sm:py-24">
        <div className={WRAP}>
          <Head title="ประวัติสมาคมฯ" href="/about" more="อ่านประวัติฉบับเต็ม" />
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-14">
            <div className="lg:col-span-7">
              <p className={`${h} text-[6.5rem] font-semibold leading-[0.85] tracking-tight text-[#0C3A5D] sm:text-[10rem] xl:text-[12rem]`}>
                <span className="sr-only">พ.ศ. 2459</span>
                <span aria-hidden className={fx.digits}>
                  {"2459".split("").map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </span>
              </p>
              <p className="mt-4 text-sm font-semibold text-[#7D6B2C]">25 เมษายน พ.ศ. 2459 (ค.ศ. 1916)</p>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-700">{ABOUT.founding}</p>
            </div>
            <Link href="/about#century" className="group relative block aspect-4/3 overflow-hidden rounded-2xl bg-[#0C3A5D] lg:col-span-5" aria-label="ศตวรรษที่ 1: ทีมชาติสยามชุดแรก">
              <Image src={CENTURY_ONE.image} alt="ทีมชาติสยามชุดแรก พ.ศ. 2458" fill sizes="(min-width: 1024px) 30rem, 100vw" className={`${ZOOM} grayscale`} />
            </Link>
          </div>
          <ol className="mt-14 grid gap-x-6 gap-y-6 border-t border-[#0C3A5D]/15 pt-6 sm:grid-cols-2 lg:grid-cols-7">
            {MILESTONES.map((m) => (
              <li key={m.year}>
                <p className={`${h} text-2xl font-semibold text-[#0C3A5D]`}>{m.year}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{m.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== สภากรรมการ: นายกสมาคมฯ + อุปนายก (ทั้งหมดที่ /organization) ===== */}
      <section className="py-16 sm:py-24">
        <div className={WRAP}>
          <Head title={`สภากรรมการ วาระ ${BOARD_TERM}`} href="/organization" more="รายชื่อทั้งหมด" />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <div className="relative aspect-3/2 overflow-hidden rounded-2xl bg-[#0C3A5D]">
                <Image src={president.photo} alt={president.name} fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover" />
              </div>
              <p className={`${h} mt-5 text-3xl font-semibold text-[#0C3A5D]`}>{president.name}</p>
              <p className="mt-1 text-[#7D6B2C]">{president.role}</p>
            </div>
            <ul className="divide-y divide-[#0C3A5D]/10 border-y border-[#0C3A5D]/10 lg:col-span-7">
              {vicePresidents.map((m) => (
                <li key={m.name} className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-5 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <span className="relative block aspect-3/2 overflow-hidden rounded-xl bg-[#0C3A5D]">
                    <Image src={m.photo} alt={m.name} fill sizes="9rem" className="object-cover" />
                  </span>
                  <span>
                    <span className={`${h} block text-lg font-medium text-[#0C3A5D] sm:text-xl`}>{m.name}</span>
                    <span className="block text-sm text-[#7D6B2C]">{m.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== ผู้สนับสนุนอย่างเป็นทางการ ===== */}
      <section className="pt-8 sm:pt-12">
        <div className={WRAP}>
          <Head title="ผู้สนับสนุนอย่างเป็นทางการ" href="/sponsors" more="ดูทั้งหมด" />
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {SPONSORS.map((s) => (
              <li key={s.name} className="relative aspect-16/7 overflow-hidden rounded-xl ring-1 ring-black/5">
                <Image src={s.logo} alt={s.name} fill sizes="(min-width: 1024px) 15rem, (min-width: 640px) 33vw, 50vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
