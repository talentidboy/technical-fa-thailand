import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, GraduationCap, MapPinned } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import { COVER_URL } from "@/lib/brand";
import { coachCentreBg, g15Bg, grassrootsBg, playAndLearnBg, talentIdBg } from "@/lib/section-images";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem, type NewsItem } from "@/lib/news";
import { THAI_LEAGUE_URL, faMeta } from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ข่าวสาร การแข่งขัน ทีมชาติไทย การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และเอกสารของสมาคมฯ",
  path: "/",
});

// ข่าวอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

const h = display.className;

const QUICK = [
  { icon: BadgeCheck, title: "ตรวจสอบใบอนุญาต", text: "ผู้ฝึกสอนฟุตบอล", href: "/verify", cta: "ตรวจสอบ" },
  { icon: GraduationCap, title: "สมัครอบรม", text: "หลักสูตรผู้ฝึกสอน AFC", href: "/coach-center", cta: "ดูรุ่นที่เปิดรับ" },
  { icon: MapPinned, title: "ทำเนียบอคาเดมี", text: "อคาเดมีที่ได้รับการรับรอง", href: "/academies", cta: "ค้นหาอคาเดมี" },
  { icon: CalendarDays, title: "โปรแกรมไทยลีก", text: "ผลและตารางคะแนน", href: THAI_LEAGUE_URL, cta: "ไปเว็บไทยลีก", external: true },
];

const TILES = [
  { href: "/news", label: "ข่าวสาร" },
  { href: "/competitions", label: "การแข่งขัน" },
  { href: "/competitions?tab=teams", label: "ทีมชาติไทย" },
  { href: "/technical", label: "พัฒนาฟุตบอล" },
  { href: "/contact", label: "ติดต่อสมาคมฯ" },
];

const PROGRAMS = [
  { href: "/coach-center", label: "ผู้ฝึกสอน" },
  { href: "/academies", label: "อคาเดมี" },
  { href: "/g15-womens-series", label: "ฟุตบอลหญิง" },
  { href: "/grassroots-football", label: "รากหญ้า" },
  { href: "/play-and-learn", label: "Play and Learn" },
];

const SPLITS = [
  { img: coachCentreBg, alt: "การอบรมผู้ฝึกสอนหลักสูตร AFC", title: "เป็นผู้ฝึกสอนฟุตบอล", text: "เริ่มเส้นทางผู้ฝึกสอนตามหลักสูตรสมาพันธ์ฟุตบอลแห่งเอเชีย ตั้งแต่ระดับ G จนถึง PRO", href: "/coach-center", cta: "ดูหลักสูตรและรุ่นที่เปิดรับ" },
  { img: g15Bg, alt: "นักฟุตบอลหญิงเยาวชนชูถ้วย G15 Women's Football Series", title: "ฟุตบอลหญิงเยาวชน", text: "G15 Women's Football Series การแข่งขันฟุตบอลหญิงรุ่นอายุไม่เกิน 15 ปีทั่วประเทศ", href: "/g15-womens-series", cta: "ไปที่ G15" },
  { img: playAndLearnBg, alt: "เด็กหญิงในกิจกรรม Play and Learn", title: "Play and Learn", text: "กิจกรรมฟุตบอลสำหรับเด็กหญิงวัย 5–8 ปี เรียนรู้และสนุกกับฟุตบอลอย่างปลอดภัย", href: "/play-and-learn", cta: "ดูกิจกรรม" },
];

// หน้าแรก FA Thailand — โครงแบบเว็บสมาคมฟุตบอลต่างประเทศ (อ้างอิง englandfootball.com / fff.fr): ระเบียบ สองสี หัวข้อแบบเดียวทั้งหน้า
// ข่าวเด่นภาพใหญ่ → การ์ดบริการด่วนวางทับขอบภาพ → ปุ่มหมวด → ข่าวล่าสุด → แถบภาพเต็มกว้าง → โครงการพัฒนา → แถบแดงทำเนียบอคาเดมี → การ์ดแบ่งครึ่งสลับซ้ายขวา → เกี่ยวกับสมาคมฯ
export default async function FaThailandHome() {
  const news = (await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 8 })).map(toNewsItem);
  const top = news[0];

  return (
    <>
      {/* ===== ข่าวเด่น ===== */}
      <section className="relative isolate flex min-h-[30rem] items-end overflow-hidden bg-[#04223A] text-white sm:min-h-[36rem]">
        <Image src={top?.imageUrl ?? COVER_URL} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#04223A] via-[#04223A]/55 to-[#04223A]/10" />
        <div className="mx-auto w-full max-w-4xl px-4 pb-28 pt-24 text-center sm:px-6 sm:pb-36">
          {top ? (
            <>
              <p className={`${h} text-xs font-semibold uppercase tracking-wide text-white/80`}>ข่าวล่าสุด · {top.date}</p>
              <h1 className={`${h} mt-3 text-3xl font-bold italic leading-tight sm:text-5xl`}>{top.title}</h1>
              <p className="mx-auto mt-4 line-clamp-2 max-w-2xl text-white/80">{top.excerpt}</p>
              <Link href={`/news/${top.id}`} className={`${h} mt-7 inline-flex h-12 items-center gap-2 rounded-md bg-white px-8 text-sm font-semibold uppercase text-[#073C5E] hover:bg-[#F2F4F7]`}>
                อ่านข่าว <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <h1 className={`${h} text-3xl font-bold italic leading-tight sm:text-5xl`}>สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</h1>
          )}
        </div>
      </section>

      {/* ===== การ์ดบริการด่วน — วางทับขอบภาพ ===== */}
      <section className="relative z-10 -mt-20 px-4 sm:-mt-24 sm:px-6">
        <div className="mx-auto max-w-6xl rounded-lg bg-white shadow-[0_18px_40px_-20px_rgb(4_34_58/0.45)] ring-1 ring-[#E3E6EB]">
          <p className={`${h} border-b border-dashed border-[#E3E6EB] px-6 py-4 text-center text-xs font-semibold uppercase text-[#073C5E]/70`}>บริการของสมาคมฯ</p>
          <ul className="grid grid-cols-2 lg:grid-cols-4">
            {QUICK.map((q, i) => {
              const Icon = q.icon;
              const cls = `${h} mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#D6001C] px-3 text-xs font-semibold uppercase text-white hover:bg-[#B00017]`;
              return (
                <li key={q.title} className={`flex flex-col items-center px-4 py-6 text-center sm:px-6 ${i % 2 ? "border-l border-[#E3E6EB]" : ""} ${i >= 2 ? "border-t border-[#E3E6EB] lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F2F4F7] text-[#073C5E]">
                    <Icon className="h-6 w-6" />
                  </span>
                  <p className={`${h} mt-3 text-lg font-bold italic text-[#073C5E]`}>{q.title}</p>
                  <p className="text-sm text-slate-500">{q.text}</p>
                  {q.external ? (
                    <a href={q.href} target="_blank" rel="noopener noreferrer" className={cls}>
                      {q.cta} <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <Link href={q.href} className={cls}>
                      {q.cta}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ===== คำนำ + ปุ่มหมวด ===== */}
      <section className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-16">
        <p className="leading-relaxed text-slate-600 sm:text-lg">
          สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ กำกับดูแลฟุตบอล ฟุตซอล และฟุตบอลชายหาดของประเทศ
          <br className="hidden sm:block" />
          ทีมชาติไทยทุกรุ่นอายุ การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และการพัฒนาเยาวชนทั่วประเทศ
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {TILES.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className={`${h} flex h-16 items-center justify-center rounded-md bg-[#073C5E] px-3 text-sm font-bold uppercase italic text-white transition-colors hover:bg-[#04223A]`}>
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== ข่าวล่าสุด ===== */}
      <section className="bg-[#F2F4F7]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionTitle title="ข่าวล่าสุด" href="/news" link="ข่าวทั้งหมด" />
          {news.length === 0 ? (
            <p className="mt-8 text-slate-500">ยังไม่มีข่าวประกาศ</p>
          ) : (
            <div className={`mt-8 grid gap-5 sm:grid-cols-2 ${news.length >= 4 ? "lg:grid-cols-4" : news.length === 3 ? "lg:grid-cols-3" : ""}`}>
              {news.map((n) => (
                <NewsCard key={n.id} n={n} wide={news.length <= 2} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===== แถบภาพเต็มกว้าง ===== */}
      <section className="relative isolate overflow-hidden bg-[#04223A] text-white">
        <Image src={talentIdBg} alt="" fill placeholder="blur" sizes="100vw" className="-z-20 object-cover object-[50%_65%]" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#04223A] via-[#04223A]/75 to-[#04223A]/10" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <p className={`${h} text-xs font-semibold uppercase text-white/75`}>ฝ่ายเทคนิค</p>
          <h2 className={`${h} mt-2 text-4xl font-bold italic leading-tight sm:text-6xl`}>
            พัฒนาฟุตบอลไทย
            <br />
            ทุกระดับ
          </h2>
          <p className="mt-4 max-w-lg leading-relaxed text-white/80">ตั้งแต่ฟุตบอลรากหญ้า เยาวชน อคาเดมี จนถึงการอบรมผู้ฝึกสอน — รวมทุกงานพัฒนาฟุตบอลของสมาคมฯ ไว้ที่เดียว</p>
          <Link href="/technical" className={`${h} mt-8 inline-flex h-12 items-center gap-2 rounded-md bg-[#D6001C] px-7 text-sm font-semibold uppercase text-white hover:bg-[#B00017]`}>
            เข้าสู่ฝ่ายเทคนิค <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ===== โครงการพัฒนา ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <SectionTitle title="โครงการพัฒนาฟุตบอล" />
        <ul className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {PROGRAMS.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className={`${h} flex h-16 items-center justify-center rounded-md bg-[#073C5E] px-3 text-sm font-bold uppercase italic text-white transition-colors hover:bg-[#04223A]`}>
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== แถบแดง: ทำเนียบอคาเดมี ===== */}
      <section className="relative isolate overflow-hidden bg-[#D6001C] text-white">
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 lg:block">
          <Image src={grassrootsBg} alt="" fill placeholder="blur" sizes="50vw" className="object-cover" />
          <div className="absolute inset-y-0 -left-px w-40 bg-[#D6001C] [clip-path:polygon(0_0,100%_0,0_100%)]" />
        </div>
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-lg">
            <h2 className={`${h} text-4xl font-bold uppercase italic leading-tight sm:text-5xl`}>ค้นหาอคาเดมี</h2>
            <p className="mt-4 leading-relaxed text-white/90">อคาเดมีที่ได้รับใบอนุญาตจากสมาคมฯ ระดับ Bronze · Silver · Gold ทั่วประเทศ — ค้นหาตามจังหวัดได้ในทำเนียบอคาเดมี</p>
            <Link href="/academies" className={`${h} mt-8 inline-flex h-12 items-center gap-2 rounded-md bg-white px-7 text-sm font-semibold uppercase text-[#D6001C] hover:bg-white/90`}>
              ดูทำเนียบอคาเดมี <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== การ์ดแบ่งครึ่ง สลับซ้ายขวา ===== */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-14 sm:px-6 sm:py-20">
        {SPLITS.map((s, i) => (
          <div key={s.title} className="grid overflow-hidden rounded-lg ring-1 ring-[#E3E6EB] md:grid-cols-2">
            <div className={`relative min-h-64 ${i % 2 ? "md:order-2" : ""}`}>
              <Image src={s.img} alt={s.alt} fill placeholder="blur" sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center bg-[#073C5E] p-8 text-white sm:p-12">
              <h3 className={`${h} text-3xl font-bold italic leading-tight sm:text-4xl`}>{s.title}</h3>
              <p className="mt-3 max-w-md leading-relaxed text-white/80">{s.text}</p>
              <Link href={s.href} className={`${h} mt-7 inline-flex h-11 w-fit items-center gap-2 rounded-md px-6 text-sm font-semibold uppercase text-white ring-1 ring-white/60 hover:bg-white hover:text-[#073C5E]`}>
                {s.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ))}
      </section>

      {/* ===== เกี่ยวกับสมาคมฯ ===== */}
      <section className="border-t border-[#E3E6EB] bg-[#F2F4F7]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <h2 className={`${h} text-3xl font-bold italic text-[#073C5E] sm:text-4xl`}>เกี่ยวกับสมาคมฯ</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">ก่อตั้งขึ้นเมื่อปี พ.ศ. 2459 ในพระบรมราชูปถัมภ์ เป็นสมาชิกสหพันธ์ฟุตบอลนานาชาติ (FIFA) และสมาพันธ์ฟุตบอลแห่งเอเชีย (AFC) สำนักงานอยู่ที่อาคาร House of Thai Football หัวหมาก กรุงเทพฯ</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 lg:col-span-6">
            {[
              { href: "/about", label: "สภากรรมการและฝ่ายงาน" },
              { href: "/documents", label: "เอกสารดาวน์โหลด" },
              { href: "/fifa-congress", label: "FIFA Congress" },
            ].map((l) => (
              <Link key={l.href} href={l.href} className={`${h} inline-flex h-12 items-center justify-between gap-2 rounded-md bg-white px-4 text-sm font-semibold text-[#073C5E] ring-1 ring-[#E3E6EB] hover:ring-[#073C5E]`}>
                {l.label} <ArrowRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function SectionTitle({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-[#073C5E]/15 pb-4">
      <h2 className={`${h} text-3xl font-bold italic text-[#073C5E] sm:text-4xl`}>{title}</h2>
      {href && (
        <Link href={href} className={`${h} inline-flex flex-none items-center gap-1.5 text-sm font-semibold uppercase text-[#D6001C] hover:underline`}>
          {link} <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

// การ์ดข่าวแบบภาพบน + แผงน้ำเงินล่าง (ขนาดเท่ากันทุกใบ)
// wide = ข่าวน้อย (1–2 ข่าว) — การ์ดกว้างขึ้น ภาพแนวนอน ไม่ปล่อยแถวว่างครึ่งหนึ่ง
function NewsCard({ n, wide = false }: { n: NewsItem; wide?: boolean }) {
  return (
    <Link href={`/news/${n.id}`} className="group flex flex-col overflow-hidden rounded-lg bg-white ring-1 ring-[#E3E6EB] transition-shadow hover:shadow-[0_14px_30px_-18px_rgb(4_34_58/0.5)]">
      <div className={`relative overflow-hidden bg-[#073C5E] ${wide ? "aspect-video" : "aspect-4/3"}`}>
        {n.imageUrl && <Image src={n.imageUrl} alt="" fill sizes={wide ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 20rem, (min-width: 640px) 50vw, 100vw"} className="object-cover transition-transform duration-500 group-hover:scale-105" />}
      </div>
      <div className="flex flex-1 flex-col bg-[#073C5E] p-4 text-white">
        <p className={`${h} text-[11px] font-semibold uppercase text-white/70`}>{n.tag ?? "ข่าวสมาคมฯ"}</p>
        <h3 className={`mt-1.5 line-clamp-3 font-semibold leading-snug ${wide ? "text-lg" : ""}`}>{n.title}</h3>
        <p className="mt-auto pt-4 text-xs text-white/60">{n.date}</p>
      </div>
    </Link>
  );
}
