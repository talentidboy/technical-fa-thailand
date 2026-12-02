import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/display";
import { condensed } from "@/components/typefaces/condensed";
import { FaChrome, FlagBand, PrivacyButton, type SearchItem } from "@/components/fa-home/FaChrome";
import { BoardTabs, ContactForm, DirectoryTabs, NewsHub } from "@/components/fa-home/Sections";
import { COVER_URL } from "@/lib/brand";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem } from "@/lib/news";
import { pageMeta } from "@/lib/seo";
import { ABOUT, CONTACT, DIRECTORY, DOCUMENTS, SECTIONS, SPONSORS, SUPPORTERS, THAI_LEAGUE_URL } from "@/lib/fa-home";

const base = pageMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ข่าวสาร การแข่งขัน ทีมชาติไทย การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และเอกสารของสมาคมฯ",
  path: "/",
});
export const metadata = {
  ...base,
  title: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ | FA Thailand",
  openGraph: { ...base.openGraph, title: "FA Thailand — สมาคมกีฬาฟุตบอลแห่งประเทศไทย" },
};

// ข่าว + วันที่บนแถบบนสุด อัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

const h = display.className;
const c = condensed.className;
const sec = (id: string) => SECTIONS.find((s) => s.id === id)!;

function SectionHead({ id, dark = false, right }: { id: string; dark?: boolean; right?: React.ReactNode }) {
  const s = sec(id);
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 border-b-2 pb-5 ${dark ? "border-white/80" : "border-[#0d1117]"}`}>
      <div>
        <p className={`${c} text-sm font-bold uppercase tracking-[0.2em] ${dark ? "text-[#ff8a9a]" : "text-[#c8102e]"}`}>
          {s.no} · {s.en}
        </p>
        <h2 className={`${h} mt-1 text-3xl font-bold leading-tight sm:text-5xl`}>{s.th}</h2>
      </div>
      {right}
    </div>
  );
}

// หน้าแรก FA Thailand (สมาคมฯ หลัก) — โครงตามร่างของผู้ใช้ครบทุกส่วน · ดีไซน์ของเราเอง: หน้าหนังสือพิมพ์กีฬา ขอบคม เส้นธงชาติ ตัวหนังสือหนัก
// เนื้อหาคงที่อยู่ที่ src/lib/fa-home.ts · ข่าวดึงจากระบบจริง · โปรแกรม/ผลการแข่งขันทีมชาติยังไม่มีแหล่งข้อมูล → ขึ้น "รอข้อมูล" (ไม่ใส่ข้อมูลสมมติ)
export default async function FaThailandHome() {
  const news = (await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 12 })).map(toNewsItem);
  const [lead, ...rest] = news;
  const highlights = rest.slice(0, 4);
  const today = new Date().toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const search: SearchItem[] = [
    ...SECTIONS.map((s) => ({ title: s.th, sub: s.en, href: `#${s.id}`, kind: "Section" })),
    ...news.map((n) => ({ title: n.title, sub: n.date, href: `/news/${n.id}`, kind: "News" })),
    ...DIRECTORY.flatMap((t) => t.rows.map((r) => ({ title: r.title, sub: r.sub, href: r.href ?? "#directory", kind: t.label.split(" · ")[0] }))),
    ...DOCUMENTS.map((d) => ({ title: d.title, sub: d.type, href: d.href ?? "#documents", kind: "Document" })),
    { title: "ฝ่ายเทคนิค", sub: "Technical — หมวดงานพัฒนาฟุตบอลไทย", href: "/technical", kind: "Gateway" },
    { title: "ไทยลีก", sub: "thaileague.co.th", href: THAI_LEAGUE_URL, kind: "Gateway" },
  ];

  return (
    <div id="top" className="min-h-svh bg-white text-[#0d1117]">
      <FaChrome today={today} search={search} />

      {/* ===== HERO ===== */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:pt-14">
        <div className="flex flex-col lg:col-span-7">
          <p className={`${c} text-sm font-bold uppercase tracking-[0.2em] text-[#c8102e]`}>The Football Association of Thailand — Est. 1916</p>
          <h1 className={`${h} mt-4 text-[clamp(2.4rem,5.2vw,4.75rem)] font-bold leading-[1.02] tracking-tight`}>
            สมาคมกีฬาฟุตบอล
            <br />
            แห่งประเทศไทย
          </h1>
          <p className={`${h} mt-3 text-xl font-medium text-[#1e2b6e] sm:text-2xl`}>ในพระบรมราชูปถัมภ์</p>
          <p className="mt-5 max-w-xl leading-relaxed text-slate-600 sm:text-lg">
            ยกระดับมาตรฐานฟุตบอล ฟุตซอล และฟุตบอลชายหาดไทยอย่างยั่งยืน ครอบคลุมทีมชาติไทยทุกรุ่นอายุ การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และโครงการพัฒนาเยาวชนทั่วประเทศ
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <a href="#highlights" className="inline-flex h-12 items-center gap-2 bg-[#0d1117] px-6 text-sm font-semibold text-white hover:bg-[#c8102e]">
              ข่าวสารและประกาศล่าสุด <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#directory" className="inline-flex h-12 items-center gap-2 px-6 text-sm font-semibold ring-2 ring-inset ring-[#0d1117] hover:bg-[#0d1117] hover:text-white">
              การแข่งขันและทีมชาติ
            </a>
          </div>

          {/* ทางเข้าพอร์ทัล */}
          <div className="mt-auto pt-10">
            <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-400`}>Gateways</p>
            <div className="mt-2 grid border-y-2 border-[#0d1117] sm:grid-cols-3">
              <Link href="/technical" className="group flex items-center justify-between gap-3 py-4 sm:pr-4">
                <span>
                  <span className={`${c} block text-xs font-bold uppercase tracking-[0.18em] text-[#c8102e]`}>01 · Technical</span>
                  <span className={`${h} text-lg font-bold`}>ฝ่ายเทคนิค</span>
                </span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-3 border-t border-slate-200 py-4 sm:border-l sm:border-t-0 sm:px-4">
                <span>
                  <span className={`${c} block text-xs font-bold uppercase tracking-[0.18em] text-[#c8102e]`}>02 · Thai League</span>
                  <span className={`${h} text-lg font-bold`}>ไทยลีก</span>
                </span>
                <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
              <div className="flex items-center justify-between gap-3 border-t border-slate-200 py-4 sm:border-l sm:border-t-0 sm:pl-4">
                <span>
                  <span className={`${c} block text-xs font-bold uppercase tracking-[0.18em] text-slate-400`}>03 · National Teams</span>
                  <span className={`${h} text-lg font-bold text-slate-400`}>ทีมชาติไทย</span>
                </span>
                <span className="bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">กำลังจัดทำ</span>
              </div>
            </div>
          </div>
        </div>

        <figure className="lg:col-span-5">
          <div className="relative mr-3 sm:mr-4">
            <div aria-hidden className="absolute -bottom-3 -right-3 h-2/3 w-2/3 bg-[#c8102e] sm:-bottom-4 sm:-right-4" />
            <div className="relative aspect-4/5 overflow-hidden bg-slate-200">
              <Image src={COVER_URL} alt="อาคาร House of Thai Football สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover object-[60%_center]" />
            </div>
          </div>
          <figcaption className="mt-6 flex items-baseline justify-between gap-4 text-xs text-slate-500 sm:mt-7">
            <span>อาคาร House of Thai Football · การกีฬาแห่งประเทศไทย หัวหมาก</span>
            <span className={`${c} flex-none font-bold uppercase tracking-[0.15em]`}>HQ</span>
          </figcaption>
        </figure>
      </section>

      {/* ตัวเลขประจำสมาคม + Match Hub */}
      <section className="border-y-2 border-[#0d1117]">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
          <dl className="grid grid-cols-3 px-4 sm:px-6 lg:col-span-8 lg:pl-6 lg:pr-0">
            {[
              { v: "1916", l: "ก่อตั้ง พ.ศ. 2459" },
              { v: "FIFA · AFC", l: "องค์กรกำกับมาตรฐาน" },
              { v: "3", l: "ฟุตบอล · ฟุตซอล · ชายหาด" },
            ].map((s, i) => (
              <div key={s.l} className={`flex flex-col-reverse py-6 ${i ? "border-l border-slate-200 pl-4 sm:pl-6" : "pr-4"}`}>
                <dt className="mt-1 text-xs text-slate-500 sm:text-sm">{s.l}</dt>
                <dd className={`${c} text-3xl font-extrabold leading-none sm:text-5xl`}>{s.v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col justify-center gap-2 bg-[#0d1117] px-6 py-6 text-white lg:col-span-4">
            <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-[#ff8a9a]`}>Match Hub · National Team</p>
            <p className="font-semibold">โปรแกรมการแข่งขันและรายชื่อนักฟุตบอลทีมชาติไทย</p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/60">
              <span className="bg-white/10 px-2 py-0.5 text-xs font-semibold text-white/70">รอประกาศ</span>
              <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-white hover:underline">
                ดูโปรแกรมไทยลีก <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ===== 01 ไฮไลต์ ===== */}
      <section id="highlights" className="scroll-mt-20 bg-[#eef0f3]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="highlights" />
          {!lead ? (
            <p className="py-10 text-sm text-slate-500">ยังไม่มีข่าวประกาศ</p>
          ) : (
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>News Update</p>
                <Link href={`/news/${lead.id}`} className="group mt-3 block">
                  <div className="relative aspect-16/10 overflow-hidden bg-[#1e2b6e]">
                    {lead.imageUrl && <Image src={lead.imageUrl} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                  </div>
                  <p className="mt-5 text-sm font-semibold text-[#c8102e]">{lead.date}</p>
                  <h3 className={`${h} mt-2 text-2xl font-semibold leading-snug group-hover:underline group-hover:underline-offset-4 sm:text-3xl`}>{lead.title}</h3>
                  <p className="mt-3 line-clamp-2 text-slate-600">{lead.excerpt}</p>
                </Link>
              </div>
              <div className="lg:col-span-5">
                <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>News Highlight</p>
                <ol className="mt-3 divide-y divide-slate-300 border-y-2 border-[#0d1117]">
                  {highlights.map((n, i) => (
                    <li key={n.id}>
                      <Link href={`/news/${n.id}`} className="group grid grid-cols-[2.5rem_1fr_auto] items-start gap-4 py-5">
                        <span className={`${c} text-3xl font-extrabold leading-none text-slate-300 group-hover:text-[#c8102e]`}>{String(i + 1).padStart(2, "0")}</span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-slate-500">{n.date}</span>
                          <span className={`${h} mt-1 line-clamp-2 block text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4`}>{n.title}</span>
                        </span>
                        <ArrowUpRight className="mt-1 h-5 w-5 text-slate-400 group-hover:text-[#0d1117]" />
                      </Link>
                    </li>
                  ))}
                  {highlights.length === 0 && <li className="py-5 text-sm text-slate-500">ประเด็นสำคัญถัดไปจะแสดงที่นี่</li>}
                </ol>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===== 02 ศูนย์รวมข่าวสาร ===== */}
      <section id="news" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead
            id="news"
            right={
              <Link href="/news" className="inline-flex items-center gap-2 text-sm font-semibold decoration-[#c8102e] decoration-2 underline-offset-[6px] hover:underline">
                ข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <NewsHub items={news} />
        </div>
      </section>

      {/* ===== 03 การแข่งขัน · ทีมชาติ · การอบรม · ใบอนุญาต ===== */}
      <section id="directory" className="scroll-mt-20 bg-[#0d1117] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="directory" dark />
          <DirectoryTabs />
        </div>
      </section>

      {/* ===== 04 แคมเปญชุดแข่งขัน + ผู้สนับสนุน ===== */}
      <section id="jersey" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="jersey" />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="relative flex min-h-80 flex-col justify-end overflow-hidden bg-[#c8102e] p-7 text-white sm:p-10 lg:col-span-6">
              <span aria-hidden className={`${c} absolute -right-4 -top-6 text-[11rem] font-extrabold uppercase leading-none text-white/10`}>Kit</span>
              <p className={`${c} relative text-sm font-bold uppercase tracking-[0.2em] text-white/70`}>Jersey Campaign</p>
              <p className={`${h} relative mt-2 text-3xl font-bold leading-tight sm:text-4xl`}>แคมเปญชุดแข่งขันทีมชาติไทย</p>
              <p className="relative mt-3 max-w-md text-sm leading-relaxed text-white/75">ชุดแข่งขันทีมชาติไทยและผู้สนับสนุนแคมเปญ — ภาพแบนเนอร์แคมเปญจะแสดงที่นี่</p>
            </div>
            <div className="lg:col-span-6">
              <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>List of supporters</p>
              <ul className="mt-3 divide-y divide-slate-200 border-y-2 border-[#0d1117]">
                {SUPPORTERS.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-4 py-3.5">
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug">{s.name}</span>
                      <span className="block text-sm text-slate-500">{s.role}</span>
                    </span>
                    <span className={`${c} flex-none text-xs font-bold uppercase tracking-[0.15em] text-[#1e2b6e]`}>{s.tag}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 05 FIFA Congress ===== */}
      <section id="fifa" className="relative isolate scroll-mt-20 overflow-hidden bg-[#1e2b6e] text-white">
        <span aria-hidden className={`${c} absolute -bottom-10 right-0 -z-10 text-[14rem] font-extrabold uppercase leading-none text-white/5`}>FIFA</span>
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className={`${c} text-sm font-bold uppercase tracking-[0.2em] text-[#ff8a9a]`}>05 · FIFA Congress · International Relations</p>
            <h2 className={`${h} mt-2 text-3xl font-bold leading-tight sm:text-5xl`}>ฟีฟ่าคองเกรสและความร่วมมือระดับนานาชาติ</h2>
            <p className="mt-5 max-w-2xl leading-relaxed text-white/75">ขับเคลื่อนนโยบายธรรมาภิบาล โครงการพัฒนาโครงสร้างพื้นฐาน สิทธิประโยชน์สมาชิก และโครงการเยาวชนร่วมกับ FIFA และ AFC อย่างต่อเนื่อง</p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <span className="inline-flex h-12 items-center gap-2 bg-white/10 px-5 text-sm font-semibold text-white/60">รายงาน FIFA Congress · เร็วๆ นี้</span>
          </div>
        </div>
      </section>

      {/* ===== 06 เกี่ยวกับสมาคม + คณะกรรมการ ===== */}
      <section id="about" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="about" />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <p className={`${c} text-[clamp(6rem,15vw,11rem)] font-extrabold leading-[0.8] text-[#1e2b6e]`}>2459</p>
              <p className="mt-3 text-sm text-slate-500">ปีที่ก่อตั้ง (ค.ศ. 1916)</p>
            </div>
            <div className="lg:col-span-7">
              <p className={`${h} text-xl font-semibold leading-relaxed sm:text-2xl`}>{ABOUT.lead}</p>
              <dl className="mt-8 grid gap-px bg-slate-200 sm:grid-cols-2">
                {ABOUT.facts.map((f) => (
                  <div key={f.k} className="bg-white py-4 pr-4 sm:odd:pr-6 sm:even:pl-6">
                    <dt className="text-xs font-semibold text-slate-500">{f.k}</dt>
                    <dd className="mt-1 font-semibold">{f.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <BoardTabs />
        </div>
      </section>

      {/* ===== 07 เอกสารดาวน์โหลด ===== */}
      <section id="documents" className="scroll-mt-20 bg-[#eef0f3]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="documents" />
          <ul className="mt-2">
            {DOCUMENTS.map((d) => {
              const inner = (
                <>
                  <span className={`${c} hidden w-24 flex-none text-sm font-bold uppercase tracking-[0.15em] text-slate-400 sm:block`}>{d.code}</span>
                  <FileText className="h-5 w-5 flex-none text-[#1e2b6e]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-[#c8102e]">{d.type}</span>
                    <span className="block font-semibold leading-snug">{d.title}</span>
                  </span>
                  {d.href ? <ArrowRight className="h-5 w-5 flex-none" /> : <span className="flex-none bg-white px-2 py-0.5 text-xs font-semibold text-slate-500">เร็วๆ นี้</span>}
                </>
              );
              return (
                <li key={d.code} className="border-b border-slate-300">
                  {d.href ? (
                    <Link href={d.href} className="flex items-center gap-4 py-5 hover:text-[#c8102e]">
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 py-5">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ===== 08 ผู้สนับสนุนอย่างเป็นทางการ ===== */}
      <section id="sponsors" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="sponsors" />
          <ul className="mt-8 grid grid-cols-2 gap-px bg-slate-200 sm:grid-cols-3 lg:grid-cols-6">
            {SPONSORS.map((s) => (
              <li key={s.name} className="flex min-h-36 flex-col justify-between bg-white p-5">
                <span className={`${c} text-xs font-bold uppercase tracking-[0.18em] text-slate-400`}>{s.role}</span>
                <span className={`${c} text-3xl font-extrabold uppercase leading-none`}>{s.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 09 ติดต่อ ===== */}
      <section id="contact" className="scroll-mt-20 bg-[#eef0f3]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="contact" />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <p className="leading-relaxed text-slate-700">ติดต่อสอบถามข้อมูลด้านการแข่งขัน การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร แคมเปญชุดแข่งขัน หรือส่งข้อความถึงเจ้าหน้าที่ได้โดยตรง</p>
              <dl className="mt-8 divide-y divide-slate-300 border-y-2 border-[#0d1117]">
                <div className="py-4">
                  <dt className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Address</dt>
                  <dd className="mt-1 leading-relaxed">{CONTACT.address}</dd>
                </div>
                <div className="py-4">
                  <dt className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Phone</dt>
                  <dd className="mt-1">
                    <a href={CONTACT.phoneHref} className={`${c} text-2xl font-extrabold hover:text-[#c8102e]`}>
                      {CONTACT.phone}
                    </a>
                  </dd>
                </div>
                <div className="py-4">
                  <dt className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Email</dt>
                  <dd className="mt-1">
                    <a href={`mailto:${CONTACT.email}`} className="font-semibold hover:text-[#c8102e] hover:underline">
                      {CONTACT.email}
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      {/* ===== ท้ายเว็บ ===== */}
      <footer className="bg-[#0d1117] text-white/60">
        <FlagBand />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="flex items-center gap-4">
              <BrandLogo tone="white" className="h-14" />
              <span className={`${h} text-base font-semibold leading-snug text-white`}>
                สมาคมกีฬาฟุตบอลแห่งประเทศไทย
                <br />
                ในพระบรมราชูปถัมภ์
              </span>
            </span>
            <p className="mt-5 max-w-sm leading-relaxed">{CONTACT.address}</p>
          </div>
          <nav aria-label="หมวดหมู่" className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 lg:col-span-7">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="py-1 hover:text-white">
                {s.th}
              </a>
            ))}
            <Link href="/technical" className="py-1 font-semibold text-white hover:underline">
              ฝ่ายเทคนิค →
            </Link>
            <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="py-1 font-semibold text-white hover:underline">
              ไทยลีก ↗
            </a>
          </nav>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs sm:px-6">
            <p className={`${c} font-semibold uppercase tracking-[0.15em] text-white/40`}>© {new Date().getFullYear()} The Football Association of Thailand</p>
            <PrivacyButton className="font-semibold text-white/70 hover:text-white hover:underline" />
          </div>
        </div>
      </footer>
    </div>
  );
}
