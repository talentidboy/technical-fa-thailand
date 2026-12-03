import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { Count, FaHero, HScroll, HistoryScroller, Kicker, Magnetic, Marquee, Parallax, Rv, ScrollProgress, Split, StackCards, Tilt, type FaSlide } from "@/components/fa-home/FaMotion";
import { CREST, headCoach, nextOf, resultsOf, thDate } from "@/components/changsuek/CsUi";
import { publicDb } from "@/lib/cached-db";
import { newsDate } from "@/lib/news";
import { FA_ARTICLES, faArticleHref, type FaArticle } from "@/lib/fa-articles";
import { CS_TEAMS, type CsFixture } from "@/lib/changsuek";
import { BOARD, BOARD_TERM, CENTURY_ONE, FA_FEATURED, MILESTONES, SPONSORS, THAI_LEAGUE_URL, faMeta, faNewsDate } from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์: ข่าวสาร ทีมชาติไทยทุกชุด ประวัติสมาคมฯ สภากรรมการ ผู้สนับสนุน และการติดต่อ",
  path: "/",
});

// ข่าวอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

// หน้าแรก FA Thailand — โทนสดแบบเว็บสหพันธ์ฟุตบอลยุคใหม่: กรมท่าเข้ม #041627 · กรมท่า #0C3A5D · ทองสว่าง #E3C46B · แดงช้างศึก #D21F3C · พื้นสว่าง #F2F5F9
// โมชั่น (src/components/fa-home/FaMotion.tsx): สไลด์ข่าวเด่นเต็มจอ · แถบข้อความวิ่งไขว้ (เอียงตามความเร็วเลื่อน) · หัวข้อเลื่อนขึ้นทีละคำ
// · การ์ดข่าวเอียงตามเมาส์ + แสงสะท้อน · ตัวเลขนับขึ้น · ทีมชาติเลื่อนแนวนอนตามการเลื่อนหน้า · การ์ดซ้อน · ไทม์ไลน์ปีเปลี่ยนตามการเลื่อน
// · ภาพ parallax · ปุ่มแม่เหล็ก · แถวลิงก์พื้นทองกวาดขึ้น · โลโก้ผู้สนับสนุนวิ่งสองแถว · แถบความคืบหน้าการอ่าน — ทั้งหมดหยุดเมื่อเครื่องตั้งลดการเคลื่อนไหว

const WRAP = "mx-auto max-w-7xl px-4 sm:px-6";
const ZOOM = "object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]";

// ข่าวเด่นในสไลด์ส่วนบน (ภาพถ่ายจริงจากข่าวทางการ)
const HERO_IDS = ["2EqgF", "UKC-W", "8Mx8u", "G-9bm", "Sw-ZQ"];
// ภาพของการ์ดทีมชาติ (ทีมที่มีภาพจากข่าว)
const TEAM_PHOTO: Record<string, string> = { men: "dimKH", women: "uTzAo", "women-u17": "7K_V7" };

const tagTh = (a: FaArticle) => (a.tag === "National Team Women" ? "ทีมชาติหญิง" : a.tag === "National Team Men" ? "ทีมชาติชาย" : "สมาคมฯ");
const cover = (id: string) => FA_ARTICLES.find((a) => a.id === id)?.cover?.src ?? null;

const QUICK_LINKS = [
  { n: "01", label: "ลีก-การแข่งขัน", sub: "โปรแกรม ผล และตารางคะแนนไทยลีก", href: THAI_LEAGUE_URL, external: true },
  { n: "02", label: "ฝ่ายเทคนิค", sub: "งานพัฒนาฟุตบอลไทย", href: "/technical" },
  { n: "03", label: "เอกสารดาวน์โหลด", sub: "ข้อบังคับ ระเบียบ และแบบฟอร์ม", href: "/documents" },
  { n: "04", label: "ติดต่อสมาคมฯ", sub: "ที่อยู่ เบอร์โทร และอีเมล", href: "/contact" },
];

type NewsItem = { key: string; ts: number; title: string; date: string; image: string | null; href: string; tag: string };

// หัวของแต่ละส่วน: ป้ายเล็ก + หัวข้อใหญ่ (คำเลื่อนขึ้น) + ปุ่มแม่เหล็ก
function Head({ kicker, title, href, more, light = false }: { kicker: string; title: string; href: string; more: string; light?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
      <div>
        <Kicker light={light}>{kicker}</Kicker>
        <Split text={title} className={`${h} mt-4 text-[2.6rem] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl ${light ? "text-white" : "text-[#041627]"}`} />
      </div>
      <Magnetic>
        <Link
          href={href}
          className={`group inline-flex min-h-13 items-center gap-3 rounded-full py-2 pl-6 pr-2 text-sm font-bold transition-colors active:scale-[0.97] ${light ? "bg-white text-[#041627] hover:bg-[#E3C46B]" : "bg-[#041627] text-white hover:bg-[#0C3A5D]"}`}
        >
          {more}
          <span className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-[-45deg] ${light ? "bg-[#041627] text-white" : "bg-[#E3C46B] text-[#041627]"}`}>
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </Magnetic>
    </div>
  );
}

function NewsImage({ src, sizes }: { src: string | null; sizes: string }) {
  return src ? (
    <Image src={src} alt="" fill sizes={sizes} className={ZOOM} />
  ) : (
    <span className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#0C3A5D] to-[#041627]">
      <BrandLogo tone="white" className="h-1/3 opacity-50" />
    </span>
  );
}

// ผลล่าสุด / นัดถัดไป (ในส่วนช้างศึก)
function MatchMini({ label, f, live = false }: { label: string; f: CsFixture; live?: boolean }) {
  const score = f.score?.split(" ")[0];
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-white/[0.06] px-5 py-4 ring-1 ring-white/10">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-xs font-semibold text-[#E3C46B]">
          {live && (
            <span className="relative flex h-2 w-2">
              <span className={`${fx.ping} absolute inset-0 rounded-full bg-[#D21F3C]`} />
              <span className="relative h-2 w-2 rounded-full bg-[#D21F3C]" />
            </span>
          )}
          {label} · {thDate(f.date)}
        </p>
        <p className={`${h} mt-1 truncate text-lg font-bold`}>
          {f.home} <span className="font-normal text-white/45">พบ</span> {f.away}
        </p>
        <p className="truncate text-xs text-white/50">{f.comp}</p>
      </div>
      {score && <p className={`${h} flex-none text-3xl font-bold tabular-nums`}>{score}</p>}
    </div>
  );
}

export default async function FaThailandHome() {
  const own = await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, tag: true, imageUrl: true, createdAt: true } });

  const slides: FaSlide[] = HERO_IDS.map((id) => FA_ARTICLES.find((a) => a.id === id))
    .filter((a): a is FaArticle => !!a?.cover)
    .map((a) => ({ href: faArticleHref(a.id), image: a.cover!.src, tag: tagTh(a), date: faNewsDate(a.date), title: a.title }));

  // ข่าวล่าสุด (ไม่ซ้ำกับสไลด์ส่วนบน): ข่าวในระบบ + ข่าวทางการของสมาคมฯ
  const news: NewsItem[] = [
    ...own.map((a) => ({ key: `n${a.id}`, ts: a.createdAt.getTime(), title: a.title, date: newsDate(a.createdAt), image: a.imageUrl, href: `/news/${a.id}`, tag: a.tag ?? "ประกาศ" })),
    ...FA_ARTICLES.filter((a) => !HERO_IDS.includes(a.id)).map((a) => ({ key: a.id, ts: new Date(`${a.date}T12:00:00+07:00`).getTime(), title: a.title, date: faNewsDate(a.date), image: a.thumb, href: faArticleHref(a.id), tag: tagTh(a) })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 5);
  const [lead, ...more] = news;

  const men = CS_TEAMS.find((t) => t.key === "men")!;
  const today = new Date().toISOString().slice(0, 10);
  const lastResult = resultsOf(men)[0];
  const nextMatch = nextOf(men, today)[0];

  const president = BOARD[0].members[0];
  const vicePresidents = BOARD[1].members.filter((m) => m.role === "อุปนายก");

  const csIntro = (
    <>
      <Kicker light>Changsuek · Thailand National Teams</Kicker>
      <Split text="ทีมชาติไทย ช้างศึก" className={`${h} mt-4 text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl`} />
      <p className="mt-5 max-w-md leading-relaxed text-white/70">
        ทีมชาติไทย {CS_TEAMS.length} ชุด ทั้งฟุตบอลชาย ฟุตบอลหญิง ฟุตซอล และฟุตบอลชายหาด พร้อมรายชื่อนักเตะ ทีมงาน และโปรแกรมการแข่งขัน
      </p>
      <div className="mt-6 space-y-2.5">
        {lastResult && <MatchMini label="ผลล่าสุด ชุดใหญ่ชาย" f={lastResult} />}
        {nextMatch && <MatchMini label="นัดถัดไป ชุดใหญ่ชาย" f={nextMatch} live />}
      </div>
      <Magnetic className="mt-7">
        <Link href="/chang-suek" className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#D21F3C] py-2 pl-6 pr-2 text-sm font-bold transition-colors hover:bg-[#B5172F] active:scale-[0.97]">
          เข้าสู่หน้าช้างศึก
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#D21F3C] transition-transform duration-300 group-hover:rotate-[-45deg]">
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </Magnetic>
    </>
  );

  return (
    <div className="-mb-16 overflow-x-clip">
      <ScrollProgress />

      {/* ===== 1. สไลด์ข่าวเด่นเต็มจอ ===== */}
      <FaHero slides={slides} brand="สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์" />

      {/* ===== 2. แถบข้อความวิ่งไขว้กัน ===== */}
      <section aria-hidden className="relative h-44 bg-[#F2F5F9] sm:h-56">
        <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 -rotate-3">
          <Marquee skew duration={38} className="bg-[#0C3A5D] py-3 text-white sm:py-4">
            {["ฟุตบอลไทย", "FA Thailand", "ฟุตซอล", "ฟุตบอลชายหาด", "ช้างศึก", "Since 1916"].map((w) => (
              <span key={w} className={`${h} flex items-center gap-8 px-4 text-4xl font-bold uppercase sm:text-6xl`}>
                <span className={fx.outline}>{w}</span>
                <span className="text-[#E3C46B]">✦</span>
              </span>
            ))}
          </Marquee>
        </div>
        <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 rotate-2">
          <Marquee skew reverse duration={30} className="bg-[#E3C46B] py-3 text-[#041627] shadow-[0_20px_40px_-20px_rgb(4_22_39/0.5)] sm:py-4">
            {["สมาคมกีฬาฟุตบอลแห่งประเทศไทย", "110 ปี", "ทีมชาติไทยทุกชุด", "ในพระบรมราชูปถัมภ์"].map((w) => (
              <span key={w} className={`${h} flex items-center gap-8 px-4 text-3xl font-bold sm:text-5xl`}>
                {w}
                <span className="text-[#D21F3C]">✦</span>
              </span>
            ))}
          </Marquee>
        </div>
      </section>

      {/* ===== 3. ข่าวล่าสุด: การ์ดเอียงตามเมาส์ ===== */}
      {lead && (
        <section id="news" className="scroll-mt-20 bg-[#F2F5F9] pb-24 pt-10 sm:pb-32">
          <div className={WRAP}>
            <Head kicker="Latest News" title="ข่าวล่าสุด" href="/news" more="ข่าวทั้งหมด" />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
              <Rv v="clip" className="sm:col-span-2 lg:row-span-2">
                <Tilt className="h-full rounded-[1.75rem]">
                  <Link href={lead.href} className="relative isolate flex h-full min-h-[26rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-[#041627] p-6 text-white sm:min-h-[34rem] sm:p-9">
                    <span className="absolute inset-0 -z-10">
                      <NewsImage src={lead.image} sizes="(min-width: 1024px) 40rem, 100vw" />
                    </span>
                    <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#041627] via-[#041627]/50 to-transparent" />
                    <span className="flex items-center gap-3 text-xs">
                      <span className="rounded-full bg-[#E3C46B] px-3 py-1 font-bold text-[#041627]">{lead.tag}</span>
                      <span className="text-white/75">{lead.date}</span>
                    </span>
                    <span className={`${h} mt-4 block text-2xl font-bold leading-snug sm:text-[2.2rem]`}>{lead.title}</span>
                    <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#E3C46B]">
                      อ่านข่าว <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                    </span>
                  </Link>
                </Tilt>
              </Rv>
              {more.map((n, k) => (
                <Rv key={n.key} v="clip" delay={(k + 1) * 110}>
                  <Tilt className="h-full rounded-[1.75rem]">
                    <Link href={n.href} className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-[#041627]/5">
                      <span className="relative block aspect-16/10 overflow-hidden bg-[#0C3A5D]">
                        <NewsImage src={n.image} sizes="(min-width: 1024px) 20rem, (min-width: 640px) 50vw, 100vw" />
                        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#0C3A5D] backdrop-blur">{n.tag}</span>
                      </span>
                      <span className="flex flex-1 flex-col p-5">
                        <span className="text-xs text-slate-500">{n.date}</span>
                        <span className={`${h} mt-1.5 line-clamp-3 font-semibold leading-snug text-[#041627] transition-colors group-hover:text-[#0C3A5D]`}>{n.title}</span>
                      </span>
                    </Link>
                  </Tilt>
                </Rv>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== 4. ตัวเลขของสมาคมฯ: นับขึ้น + ปีก่อตั้งตัวโปร่งเลื่อนช้า ===== */}
      <section className="relative isolate overflow-hidden bg-[#0C3A5D] py-24 text-white sm:py-32">
        <Parallax speed={0.25} className="pointer-events-none absolute inset-x-0 top-1/4 -z-10 select-none text-center">
          <span aria-hidden className={`${h} ${fx.outline} block text-[34vw] font-bold leading-none text-white/[0.08]`}>
            2459
          </span>
        </Parallax>
        <div className={WRAP}>
          <Kicker light>Since 1916</Kicker>
          <Split text="110 ปี ของฟุตบอลไทย" className={`${h} mt-4 max-w-3xl text-[2.6rem] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl`} />
          <dl className="mt-14 grid gap-px overflow-hidden rounded-[1.75rem] bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { v: 110, u: "ปี", l: "ก่อตั้งเมื่อ 25 เมษายน พ.ศ. 2459" },
              { v: 37, u: "ของโลก", l: "สมาชิกฟีฟ่าลำดับที่ 37 ชาติแรกของเอเชีย (พ.ศ. 2468)" },
              { v: CS_TEAMS.length, u: "ชุด", l: "ทีมชาติไทย ชาย หญิง ฟุตซอล ฟุตบอลชายหาด" },
              { v: 17, u: "สมัย", l: "แชมป์คิงส์คัพของทีมชาติไทยชุดใหญ่ ล่าสุด พ.ศ. 2569" },
            ].map((s, k) => (
              <Rv key={s.l} delay={k * 120} className="bg-[#0C3A5D]">
                <div className="flex h-full flex-col-reverse justify-end p-7 sm:p-8">
                  <dt className="mt-3 text-sm leading-relaxed text-white/70">{s.l}</dt>
                  <dd className="flex items-baseline gap-2">
                    <Count to={s.v} className={`${h} text-7xl font-bold leading-none text-[#E3C46B] sm:text-8xl`} />
                    <span className={`${h} text-xl font-semibold`}>{s.u}</span>
                  </dd>
                </div>
              </Rv>
            ))}
          </dl>
        </div>
      </section>

      {/* ===== 5. ช้างศึก: ทีมชาติเลื่อนแนวนอนตามการเลื่อนหน้า ===== */}
      <section className="relative isolate overflow-hidden bg-[#050E1A] py-20 text-white lg:overflow-visible lg:py-0">
        <Image src={CREST} alt="" aria-hidden width={487} height={640} className={`${fx.float} pointer-events-none absolute -right-16 top-10 -z-10 w-72 opacity-[0.06] lg:hidden`} />
        <div className={`${WRAP} mb-10 lg:hidden`}>{csIntro}</div>
        <HScroll label="ทีมชาติไทยทุกชุด">
          <div className="relative hidden w-[30rem] flex-none flex-col justify-center pr-10 lg:flex">
            <Image src={CREST} alt="" aria-hidden width={487} height={640} className={`${fx.float} pointer-events-none absolute -left-10 -top-6 -z-10 w-80 opacity-[0.07]`} />
            {csIntro}
          </div>
          {CS_TEAMS.map((t, k) => {
            const photo = TEAM_PHOTO[t.slug] ? cover(TEAM_PHOTO[t.slug]) : null;
            const coach = headCoach(t)?.name;
            return (
              <div key={t.slug} role="listitem" className="flex-none snap-start self-center">
                <Link
                  href={`/chang-suek/${t.slug}`}
                  className="group relative isolate flex h-[24rem] w-[17rem] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-linear-to-br from-[#12294A] to-[#0A1829] p-6 ring-1 ring-white/10 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-2 hover:shadow-[0_40px_60px_-30px_rgb(210_31_60/0.6)] hover:ring-[#D21F3C]/70 sm:w-[19rem] lg:h-[28rem]"
                >
                  {photo ? (
                    <>
                      <Image src={photo} alt="" fill sizes="19rem" className={`-z-20 ${ZOOM}`} />
                      <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-[#050E1A]/50 to-[#050E1A]/10" />
                    </>
                  ) : (
                    <Image src={CREST} alt="" aria-hidden width={487} height={640} className="absolute -bottom-10 -right-12 -z-10 w-56 rotate-12 opacity-[0.08] transition-transform duration-700 group-hover:rotate-0 group-hover:scale-110" />
                  )}
                  <span className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/85 backdrop-blur">{t.group}</span>
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white/10 transition-[transform,background-color] duration-300 group-hover:rotate-[-45deg] group-hover:bg-[#D21F3C]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </span>
                  <span>
                    <span className={`${h} block text-[11px] font-bold text-white/40`}>{String(k + 1).padStart(2, "0")}</span>
                    <span className={`${h} mt-1 block text-4xl font-bold leading-none`}>{t.short}</span>
                    <span className="mt-3 block truncate text-sm text-white/65">{coach ? `หัวหน้าผู้ฝึกสอน ${coach}` : t.players.length ? `${t.players.length} นักเตะ` : t.name}</span>
                  </span>
                </Link>
              </div>
            );
          })}
        </HScroll>
      </section>

      {/* ===== 6. เรื่องเด่น: การ์ดซ้อน ===== */}
      <section className="bg-white py-24 sm:py-32">
        <div className={WRAP}>
          <Head kicker="Highlights" title="เรื่องเด่นของสมาคมฯ" href="/highlights" more="ดูทั้งหมด" />
          <div className="mt-12">
            <StackCards>
              {FA_FEATURED.map((n, k) => (
                <Link
                  key={n.id}
                  href={n.href}
                  className={`group grid overflow-hidden rounded-[2rem] text-white shadow-[0_30px_60px_-30px_rgb(4_22_39/0.6)] lg:min-h-[30rem] lg:grid-cols-2 ${["bg-[#0C3A5D]", "bg-[#041627]", "bg-[#13507F]"][k % 3]}`}
                >
                  <span className="relative block aspect-16/10 overflow-hidden lg:aspect-auto">
                    <Image src={n.image} alt="" fill sizes="(min-width: 1024px) 40rem, 100vw" className={ZOOM} />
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
          </div>
        </div>
      </section>

      {/* ===== 7. ประวัติ: ปีตัวใหญ่เปลี่ยนตามการเลื่อน ===== */}
      <section className="bg-[#F2F5F9] py-24 sm:py-32">
        <div className={WRAP}>
          <Head kicker="Our History" title="ประวัติสมาคมฯ" href="/about" more="อ่านประวัติฉบับเต็ม" />
          <div className="mt-14">
            <HistoryScroller
              items={MILESTONES}
              media={
                <Link href="/about#century" className="group relative block aspect-4/3 overflow-hidden rounded-[1.75rem] bg-[#0C3A5D]" aria-label="ศตวรรษที่ 1: ทีมชาติสยามชุดแรก">
                  <Parallax speed={-0.08} className="absolute -inset-y-10 inset-x-0">
                    <Image src={CENTURY_ONE.image} alt="ทีมชาติสยามชุดแรก พ.ศ. 2458" fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0" />
                  </Parallax>
                  <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#0C3A5D] backdrop-blur">ทีมชาติสยามชุดแรก พ.ศ. 2458</span>
                </Link>
              }
            />
          </div>
        </div>
      </section>

      {/* ===== 8. สภากรรมการ ===== */}
      <section className="bg-white py-24 sm:py-32">
        <div className={WRAP}>
          <Head kicker="Board & Executives" title={`สภากรรมการ วาระ ${BOARD_TERM}`} href="/organization" more="รายชื่อทั้งหมด" />
          <div className="mt-12 grid gap-5 lg:grid-cols-12">
            <Rv v="clip" className="lg:col-span-5">
              <figure className="group relative isolate flex h-full min-h-[26rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-[#0C3A5D] p-7 text-white sm:p-9">
                <Image src={president.photo} alt={president.name} fill sizes="(min-width: 1024px) 34rem, 100vw" className={`-z-20 ${ZOOM}`} />
                <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#041627] via-[#041627]/30 to-transparent" />
                <figcaption>
                  <span className="rounded-full bg-[#E3C46B] px-3 py-1 text-xs font-bold text-[#041627]">นายกสมาคมฯ</span>
                  <span className={`${h} mt-4 block text-4xl font-bold`}>{president.name}</span>
                  <span className="mt-1 block text-sm text-white/75">{president.role}</span>
                </figcaption>
              </figure>
            </Rv>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:col-span-7">
              {vicePresidents.map((m, k) => (
                <Rv key={m.name} v="up" delay={k * 90}>
                  <figure className="group h-full overflow-hidden rounded-[1.5rem] bg-[#F2F5F9]">
                    <span className="relative block aspect-4/5 overflow-hidden">
                      <Image src={m.photo} alt={m.name} fill sizes="(min-width: 1024px) 15rem, (min-width: 640px) 33vw, 50vw" className={`grayscale transition-[filter] duration-500 group-hover:grayscale-0 ${ZOOM}`} />
                    </span>
                    <figcaption className="p-4">
                      <span className={`${h} block font-semibold leading-snug text-[#041627]`}>{m.name}</span>
                      <span className="text-xs text-[#9B7F2E]">{m.role}</span>
                    </figcaption>
                  </figure>
                </Rv>
              ))}
              <Rv v="up" delay={vicePresidents.length * 90}>
                <Link href="/organization" className="group flex h-full min-h-48 flex-col justify-between rounded-[1.5rem] bg-[#041627] p-5 text-white transition-colors hover:bg-[#0C3A5D]">
                  <span className="text-sm text-white/65">กรรมการกลาง เลขาธิการ และคณะกรรมการวินัย</span>
                  <span className={`${h} flex items-center justify-between text-xl font-bold`}>
                    ดูทั้งหมด
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E3C46B] text-[#041627] transition-transform duration-300 group-hover:rotate-[-45deg]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </span>
                </Link>
              </Rv>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 9. ลิงก์สำคัญ: แถวใหญ่ พื้นทองกวาดขึ้นเมื่อชี้ ===== */}
      <section className="bg-[#041627] py-24 text-white sm:py-32">
        <div className={WRAP}>
          <Kicker light>Quick Access</Kicker>
          <Split text="ลิงก์สำคัญ" className={`${h} mt-4 text-[2.6rem] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl`} />
          <ul className="mt-12 border-b border-white/15">
            {QUICK_LINKS.map((q, k) => (
              <li key={q.label}>
                <Rv v="left" delay={k * 90}>
                  <a
                    href={q.href}
                    {...(q.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`${fx.row} group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 border-t border-white/15 px-2 py-6 transition-colors duration-300 hover:text-[#041627] sm:grid-cols-[5rem_minmax(0,1fr)_minmax(0,18rem)_auto] sm:px-4 sm:py-8`}
                  >
                    <span className={`${h} text-sm font-bold text-white/40 group-hover:text-[#041627]/60`}>{q.n}</span>
                    <span className={`${h} text-3xl font-bold transition-transform duration-500 group-hover:translate-x-3 sm:text-5xl`}>{q.label}</span>
                    <span className="hidden text-sm text-white/60 group-hover:text-[#041627]/75 sm:block">{q.sub}</span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full ring-1 ring-white/25 transition-[transform,background-color] duration-500 group-hover:rotate-[-45deg] group-hover:bg-[#041627] group-hover:text-[#E3C46B] group-hover:ring-0">
                      {q.external ? <ArrowUpRight className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />}
                      {q.external && <span className="sr-only">(เปิดเว็บไทยลีก)</span>}
                    </span>
                  </a>
                </Rv>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 10. ผู้สนับสนุน: โลโก้วิ่งสองแถวสวนกัน (ท้ายเว็บโค้งทับขอบล่าง) ===== */}
      <section className="bg-white pb-36 pt-24 sm:pt-32">
        <div className={WRAP}>
          <Head kicker="Official Partners" title="ผู้สนับสนุนอย่างเป็นทางการ" href="/sponsors" more="ดูทั้งหมด" />
        </div>
        <div className="mt-12 space-y-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          {[false, true].map((rev) => (
            <Marquee key={String(rev)} reverse={rev} duration={rev ? 46 : 40} pausable>
              {SPONSORS.map((s) => (
                <span key={s.name} className="relative mx-2 block aspect-16/7 w-52 flex-none overflow-hidden rounded-2xl ring-1 ring-black/5 transition-transform duration-300 hover:scale-105 sm:w-64">
                  <Image src={s.logo} alt={rev ? "" : s.name} fill sizes="16rem" className="object-cover" />
                </span>
              ))}
            </Marquee>
          ))}
        </div>
      </section>
    </div>
  );
}
