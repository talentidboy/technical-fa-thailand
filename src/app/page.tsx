import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/display";
import { condensed } from "@/components/typefaces/condensed";
import { coachCentreBg, g15Bg, talentIdBg } from "@/lib/section-images";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem } from "@/lib/news";
import { pageMeta } from "@/lib/seo";

const base = pageMeta({
  description:
    "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ทางเข้าฝ่ายเทคนิค ไทยลีก และทีมชาติไทย พร้อมข่าวสารล่าสุดของสมาคมฯ",
  path: "/",
});
export const metadata = {
  ...base,
  title: "FA Thailand",
  openGraph: { ...base.openGraph, title: "FA Thailand" },
};

// ข่าว + วันที่บนแถบบนสุด อัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

const THAI_LEAGUE_URL = "https://thaileague.co.th/224";
const h = display.className;
const c = condensed.className;
const NAV = [
  { href: "/technical", label: "ฝ่ายเทคนิค" },
  { href: THAI_LEAGUE_URL, label: "ไทยลีก", external: true },
  { href: "#teams", label: "ทีมชาติไทย" },
  { href: "#news", label: "ข่าวสาร" },
  { href: "#about", label: "เกี่ยวกับสมาคมฯ" },
];
const TEAMS = [
  "ชุดใหญ่ชาย",
  "ฟุตบอลหญิง",
  "U-23",
  "U-20",
  "U-17",
  "ฟุตซอล",
  "ฟุตบอลชายหาด",
];

// แถบธงชาติ แดง-ขาว-น้ำเงิน-ขาว-แดง (สัดส่วน 1:1:2:1:1) — เส้นคั่นประจำหน้านี้
function FlagBand({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex flex-col ${className}`}>
      <span className="h-0.5 bg-[#c8102e]" />
      <span className="h-0.5 bg-white" />
      <span className="h-1 bg-[#1e2b6e]" />
      <span className="h-0.5 bg-white" />
      <span className="h-0.5 bg-[#c8102e]" />
    </div>
  );
}

function Eyebrow({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`${c} text-sm font-bold uppercase tracking-[0.2em] ${className}`}
    >
      {children}
    </p>
  );
}

// หน้าแรก FA Thailand (ทางเข้ารวมของสมาคมฯ) — แนวหน้าหนังสือพิมพ์กีฬา: ตัวหนังสือหนัก เส้นคม ภาพจริงของสมาคมฯ ไม่มีกล่องมุมมน
// ทางเข้า 3 ทาง: ฝ่ายเทคนิค (/technical) · ไทยลีก (เว็บภายนอก) · ทีมชาติไทย (ยังไม่มีหน้า — ขึ้น "กำลังจัดทำ")
export default async function FaThailandHome() {
  const news = (
    await publicDb.announcement.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
    })
  ).map(toNewsItem);
  const [lead, ...more] = news;
  const today = new Date().toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-svh bg-white text-[#0d1117]">
      {/* ===== แถบบนสุด ===== */}
      <div className="bg-[#0d1117] text-white/65">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-xs sm:px-6">
          <span
            className={`${c} truncate font-semibold uppercase tracking-[0.18em]`}
          >
            The Football Association of Thailand · Est. 1916
          </span>
          <span className="hidden flex-none sm:block">{today}</span>
        </div>
      </div>

      {/* ===== หัวเว็บ ===== */}
      <header className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <BrandLogo tone="navy" className="h-12 sm:h-14" priority />
            <span className="min-w-0 border-l-2 border-[#0d1117] pl-3 leading-tight">
              <span
                className={`${h} block text-[15px] font-semibold sm:text-base`}
              >
                สมาคมกีฬาฟุตบอลแห่งประเทศไทย
              </span>
              <span className="block text-xs text-slate-500">
                ในพระบรมราชูปถัมภ์
              </span>
            </span>
          </Link>
          <nav
            aria-label="เมนูหลัก"
            className="-mx-1 flex w-full gap-1 overflow-x-auto text-sm font-semibold lg:ml-auto lg:w-auto"
          >
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                {...(n.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="inline-flex flex-none items-center gap-1 px-3 py-2 underline-offset-[6px] decoration-[#c8102e] decoration-2 hover:underline"
              >
                {n.label}
                {n.external && (
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                )}
              </Link>
            ))}
          </nav>
        </div>
        <FlagBand />
      </header>

      {/* ===== หน้าแรก: พาดหัว + ภาพ ===== */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <div className="flex flex-col lg:col-span-7">
          <Eyebrow className="text-[#c8102e]">Since 1916</Eyebrow>
          <h1
            className={`${h} mt-4 text-[clamp(3.4rem,8.5vw,8rem)] font-bold leading-[0.95] tracking-tight`}
          >
            บ้านของ
            <br />
            ฟุตบอลไทย
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            กำกับดูแลฟุตบอล ฟุตซอล และฟุตบอลชายหาดของประเทศ — ทีมชาติไทยทุกรุ่นอายุ
            การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และโครงการพัฒนาเยาวชนทั่วประเทศ
          </p>
          <a
            href="#portals"
            className="mt-8 inline-flex w-fit items-center gap-3 bg-[#0d1117] py-3.5 pl-5 pr-4 text-sm font-semibold text-white transition-colors hover:bg-[#c8102e]"
          >
            เลือกทางเข้า
            <span className="flex h-6 w-6 items-center justify-center bg-white/15">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
          <dl className="mt-auto grid grid-cols-3 border-t-2 border-[#0d1117] pt-10 lg:pt-12">
            {[
              { v: "1916", l: "ปีที่ก่อตั้งสมาคมฯ" },
              { v: "3", l: "ฟุตบอล · ฟุตซอล · ชายหาด" },
              { v: "FIFA", l: "สมาชิก FIFA และ AFC" },
            ].map((s, i) => (
              <div
                key={s.l}
                className={`flex flex-col-reverse pt-5 ${i ? "border-l border-slate-200 pl-4 sm:pl-6" : "pr-4"}`}
              >
                <dt className="mt-1 text-xs text-slate-500 sm:text-sm">
                  {s.l}
                </dt>
                <dd
                  className={`${c} text-4xl font-extrabold leading-none sm:text-6xl`}
                >
                  {s.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="lg:col-span-5">
          {/* บล็อกแดงซ้อนหลังภาพ แบบโปสเตอร์ */}
          <div className="relative mr-3 sm:mr-4">
          <div
            aria-hidden
            className="absolute -bottom-3 -right-3 h-2/3 w-2/3 bg-[#c8102e] sm:-bottom-4 sm:-right-4"
          />
          <div className="relative aspect-4/5 overflow-hidden bg-slate-200">
            <Image
              src={g15Bg}
              alt="นักฟุตบอลหญิงเยาวชนชูถ้วยแชมป์ G15 Women's Football Series"
              fill
              priority
              placeholder="blur"
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[42%_center]"
            />
          </div>
          </div>
          <figcaption className="mt-6 flex items-baseline justify-between gap-4 text-xs text-slate-500 sm:mt-7">
            <span>ฟุตบอลหญิงเยาวชน · G15 Women&apos;s Football Series</span>
            <span
              className={`${c} flex-none font-bold uppercase tracking-[0.15em]`}
            >
              FA Thailand
            </span>
          </figcaption>
        </figure>
      </section>

      {/* ===== ทางเข้า 3 ทาง ===== */}
      <section id="portals" className="scroll-mt-4 bg-[#0d1117] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
            <h2 className={`${h} text-4xl font-bold sm:text-6xl`}>
              เลือกทางเข้า
            </h2>
            <Eyebrow className="text-white/45">Gateways · 03</Eyebrow>
          </div>

          <div className="mt-10 grid gap-px bg-white/15 md:grid-cols-3">
            {/* 01 ฝ่ายเทคนิค */}
            <Link
              href="/technical"
              className="group flex flex-col bg-[#0d1117] p-6 sm:p-7"
            >
              <PortalHead no="01" th="ฝ่ายเทคนิค" en="Technical" />
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                ศูนย์อบรมผู้ฝึกสอน · Academy Licensing · G15 · Play and Learn ·
                ฟุตบอลรากหญ้า · Talent ID · ข้อมูลและบทความเทคนิค
              </p>
              <div className="mt-auto pt-6">
                <div className="relative aspect-16/10 overflow-hidden bg-slate-800">
                  <Image
                    src={coachCentreBg}
                    alt=""
                    fill
                    placeholder="blur"
                    sizes="(min-width: 768px) 30vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </div>
              <PortalGo label="เข้าสู่ฝ่ายเทคนิค" />
            </Link>

            {/* 02 ไทยลีก (เว็บภายนอก) */}
            <a
              href={THAI_LEAGUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col bg-[#0d1117] p-6 sm:p-7"
            >
              <PortalHead no="02" th="ไทยลีก" en="Thai League" external />
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                โปรแกรมการแข่งขัน ผลการแข่งขัน และตารางคะแนนลีกอาชีพของไทย — เว็บไซต์
                thaileague.co.th
              </p>
              <div className="mt-auto pt-6">
                <div className="relative flex aspect-16/10 flex-col justify-center overflow-hidden bg-[#c8102e] px-6">
                  <span
                    aria-hidden
                    className={`${c} absolute -bottom-7 -right-2 text-[8.5rem] font-extrabold uppercase leading-none text-white/10 transition-transform duration-700 group-hover:-translate-x-2`}
                  >
                    League
                  </span>
                  <span
                    className={`${c} relative text-6xl font-extrabold uppercase leading-[0.82]`}
                  >
                    Thai
                    <br />
                    League
                  </span>
                  <span className="relative mt-4 flex gap-1.5">
                    {["T1", "T2", "T3"].map((t) => (
                      <span
                        key={t}
                        className={`${c} border border-white/70 px-2 py-0.5 text-sm font-bold`}
                      >
                        {t}
                      </span>
                    ))}
                  </span>
                </div>
              </div>
              <PortalGo label="ไปเว็บไทยลีก" external />
            </a>

            {/* 03 ทีมชาติไทย — ยังไม่มีหน้า */}
            <div
              id="teams"
              className="flex scroll-mt-4 flex-col bg-[#0d1117] p-6 sm:p-7"
            >
              <PortalHead no="03" th="ทีมชาติไทย" en="National Teams" />
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {TEAMS.map((t) => (
                  <li
                    key={t}
                    className="border border-white/20 px-2 py-0.5 text-xs text-white/70"
                  >
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-6">
                <div className="relative aspect-16/10 overflow-hidden bg-[#1e2b6e]">
                  <Image
                    src={talentIdBg}
                    alt=""
                    fill
                    placeholder="blur"
                    sizes="(min-width: 768px) 30vw, 100vw"
                    className="object-cover object-[50%_70%] opacity-70 mix-blend-luminosity"
                  />
                  <div className="absolute inset-0 bg-[#1e2b6e]/35" />
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4 text-sm">
                <span className="font-semibold text-white/50">หน้าทีมชาติไทย</span>
                <span className="bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/70">
                  กำลังจัดทำ
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== ข่าวสาร ===== */}
      <section id="news" className="scroll-mt-4">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#0d1117] pb-5">
            <div>
              <Eyebrow className="text-[#c8102e]">Latest</Eyebrow>
              <h2 className={`${h} mt-1 text-4xl font-bold sm:text-6xl`}>
                ข่าวสาร
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-2 text-sm font-semibold underline-offset-[6px] decoration-[#c8102e] decoration-2 hover:underline"
            >
              ข่าวทั้งหมด
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {!lead ? (
            <p className="py-12 text-sm text-slate-500">ยังไม่มีข่าวประกาศ</p>
          ) : (
            <div className="grid gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
              <Link href={`/news/${lead.id}`} className="group lg:col-span-7">
                <div className="relative aspect-16/10 overflow-hidden bg-slate-200">
                  {lead.imageUrl && (
                    <Image
                      src={lead.imageUrl}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 55vw, 100vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <p className="mt-5 text-sm font-semibold text-[#c8102e]">
                  {lead.date}
                </p>
                <h3
                  className={`${h} mt-2 text-2xl font-semibold leading-snug group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-3xl`}
                >
                  {lead.title}
                </h3>
                <p className="mt-3 line-clamp-2 text-slate-600">
                  {lead.excerpt}
                </p>
              </Link>
              <ol className="divide-y divide-slate-200 border-t border-slate-200 lg:col-span-5 lg:border-t-0">
                {more.map((n, i) => (
                  <li key={n.id}>
                    <Link
                      href={`/news/${n.id}`}
                      className="group grid grid-cols-[2.5rem_1fr_auto] items-start gap-4 py-5 first:pt-0 lg:first:pt-0"
                    >
                      <span
                        className={`${c} text-3xl font-extrabold leading-none text-slate-300 group-hover:text-[#c8102e]`}
                      >
                        {String(i + 2).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-500">
                          {n.date}
                        </span>
                        <span
                          className={`${h} mt-1 line-clamp-2 block text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4`}
                        >
                          {n.title}
                        </span>
                      </span>
                      <ArrowUpRight className="mt-1 h-5 w-5 text-slate-300 group-hover:text-[#0d1117]" />
                    </Link>
                  </li>
                ))}
                {more.length === 0 && (
                  <li className="py-5 text-sm text-slate-500">
                    ข่าวถัดไปจะแสดงที่นี่
                  </li>
                )}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* ===== เกี่ยวกับสมาคมฯ + ติดต่อ ===== */}
      <section id="about" className="scroll-mt-4 bg-[#eef0f3]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <Eyebrow className="text-[#1e2b6e]">About</Eyebrow>
            <p
              className={`${c} mt-2 text-[clamp(6rem,16vw,12rem)] font-extrabold leading-[0.8] text-[#1e2b6e]`}
            >
              2459
            </p>
            <p className="mt-3 text-sm text-slate-500">ปีที่ก่อตั้ง (ค.ศ. 1916)</p>
          </div>
          <div className="lg:col-span-7">
            <h2 className={`${h} text-3xl font-bold leading-tight sm:text-4xl`}>
              สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์
            </h2>
            <p className="mt-5 max-w-2xl leading-relaxed text-slate-700">
              ก่อตั้งขึ้นเมื่อปี พ.ศ. 2459 ทำหน้าที่กำกับดูแลกีฬาฟุตบอล ฟุตซอล และฟุตบอลชายหาด
              รวมถึงทีมชาติไทยทุกรุ่นอายุ ภายใต้ข้อบังคับสมาคมฯ ที่สอดคล้องกับ FIFA และ AFC
            </p>
            <dl
              id="contact"
              className="mt-10 grid scroll-mt-4 gap-6 border-t-2 border-[#0d1117] pt-6 sm:grid-cols-3"
            >
              <div>
                <dt
                  className="text-xs font-semibold text-slate-500"
                >
                  ที่อยู่
                </dt>
                <dd className="mt-2 text-sm leading-relaxed">
                  อาคาร House of Thai Football เลขที่ 286 การกีฬาแห่งประเทศไทย
                  (หัวหมาก) กรุงเทพฯ 10240
                </dd>
              </div>
              <div>
                <dt
                  className="text-xs font-semibold text-slate-500"
                >
                  โทรศัพท์
                </dt>
                <dd className="mt-2 text-sm">
                  <a
                    href="tel:020117177"
                    className="font-semibold hover:underline"
                  >
                    02-011-7177
                  </a>
                </dd>
              </div>
              <div>
                <dt
                  className="text-xs font-semibold text-slate-500"
                >
                  อีเมล
                </dt>
                <dd className="mt-2 text-sm">
                  <a
                    href="mailto:info@fathailand.org"
                    className="font-semibold hover:underline"
                  >
                    info@fathailand.org
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ===== ท้ายเว็บ ===== */}
      <footer className="bg-[#0d1117] text-white/60">
        <FlagBand />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-10 text-sm sm:px-6">
          <span className="flex items-center gap-4">
            <BrandLogo tone="white" className="h-12" />
            <span className="leading-relaxed">
              สมาคมกีฬาฟุตบอลแห่งประเทศไทย
              <br />
              ในพระบรมราชูปถัมภ์
            </span>
          </span>
          <nav
            aria-label="ทางเข้า"
            className="flex flex-wrap gap-x-6 gap-y-2 font-semibold text-white/80"
          >
            <Link href="/technical" className="hover:text-white">
              ฝ่ายเทคนิค
            </Link>
            <a
              href={THAI_LEAGUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              ไทยลีก ↗
            </a>
            <Link href="/news" className="hover:text-white">
              ข่าวสาร
            </Link>
          </nav>
        </div>
        <div className="border-t border-white/10">
          <p
            className={`${c} mx-auto max-w-7xl px-4 py-5 text-xs font-semibold uppercase tracking-[0.15em] text-white/40 sm:px-6`}
          >
            © {new Date().getFullYear()} The Football Association of Thailand
          </p>
        </div>
      </footer>
    </div>
  );
}

function PortalHead({
  no,
  th,
  en,
  external = false,
}: {
  no: string;
  th: string;
  en: string;
  external?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <span
          className={`${c} text-5xl font-extrabold leading-none text-[#c8102e]`}
        >
          {no}
        </span>
        <h3 className={`${h} mt-3 text-3xl font-bold`}>{th}</h3>
        <p
          className={`${c} text-sm font-bold uppercase tracking-[0.2em] text-white/45`}
        >
          {en}
          {external && <span className="ml-2 font-sans text-xs font-medium normal-case tracking-normal text-white/40">· เว็บภายนอก</span>}
        </p>
      </div>
    </div>
  );
}

function PortalGo({
  label,
  external = false,
}: {
  label: string;
  external?: boolean;
}) {
  const Icon = external ? ArrowUpRight : ArrowRight;
  return (
    <span className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4 text-sm font-semibold">
      <span>{label}</span>
      <span className="flex h-9 w-9 flex-none items-center justify-center bg-white text-[#0d1117] transition-colors group-hover:bg-[#c8102e] group-hover:text-white">
        <Icon className="h-4 w-4" />
      </span>
    </span>
  );
}
