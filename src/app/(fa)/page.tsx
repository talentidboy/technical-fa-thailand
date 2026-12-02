import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, BadgeCheck, FileText, GraduationCap, Trophy, Users, type LucideIcon } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import { NewsHub } from "@/components/fa-home/Sections";
import { COVER_URL } from "@/lib/brand";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem } from "@/lib/news";
import { ABOUT, COMMITTEE, DEPARTMENTS, DIRECTORY, DOCUMENTS, FIFA_FOCUS, FIFA_TEXT, HERO, SPONSORS, SUPPORTERS, THAI_LEAGUE_URL, faMeta, section, type SectionId } from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ข่าวสาร การแข่งขัน ทีมชาติไทย ชุดแข่งขัน เกี่ยวกับสมาคม เอกสาร และการติดต่อ",
  path: "/",
});

// ข่าวอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

const h = display.className;

// ลิงก์ด่วนข้างข่าวไฮไลต์ — ฝ่ายเทคนิคมีแค่ทางเข้าหลัก ไม่ลิงก์หมวดย่อย
const QUICK_LINKS = [
  { label: "โปรแกรมไทยลีก", href: THAI_LEAGUE_URL, external: true },
  { label: "ฝ่ายเทคนิค", href: "/technical" },
  { label: "เอกสารดาวน์โหลด", href: "/documents" },
  { label: "ติดต่อสมาคมฯ", href: "/contact" },
];

const DIRECTORY_ICONS: Record<string, LucideIcon> = { competitions: Trophy, teams: Users, coaching: GraduationCap, licensing: BadgeCheck };

// หน้าแรก FA Thailand (สมาคมฯ หลัก)
// เนื้อหา: ตามไฟล์ร่างของผู้ใช้ (ยกเว้นส่วนติดต่อ — ข้อมูลติดต่ออยู่ท้ายเว็บแล้ว · แบบฟอร์มอยู่หน้า /contact) (ข้อความอยู่ที่ src/lib/fa-home.ts) — ข่าวจากระบบจริง · ส่วนที่ไฟล์ร่างใช้ข้อมูลสมมติ (นัดแข่ง/รายชื่อนักเตะ) ขึ้น "รอประกาศ"
// ไม่แสดงหมวดย่อยของฝ่ายเทคนิค — มีแค่ทางเข้า /technical
// ดีไซน์: อิงเว็บสมาคมฟุตบอลฝรั่งเศส (fff.fr) ในแบบของเรา — สีกรมท่า #0C3A5D · ขาว · ทอง #9B8740
export default async function FaThailandHome() {
  const news = (await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 9 })).map(toNewsItem);
  const [lead, ...rest] = news;

  return (
    <>
      {/* ===== ส่วนบน: ภาพอาคารเต็มพื้นที่ + ชั้นสีกรมท่า ===== */}
      <section className="relative isolate overflow-hidden bg-[#082941] text-white">
        <Image src={COVER_URL} alt="อาคาร House of Thai Football สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="100vw" className="-z-20 object-cover object-[72%_center]" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#082941] via-[#082941]/90 to-[#082941]/55 lg:via-[#082941]/80 lg:to-[#082941]/10" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-linear-to-t from-[#082941] to-transparent" />
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-14 sm:px-6 sm:pt-20 lg:pb-20 lg:pt-24">
          <div className="max-w-2xl">
            <p className={`${h} flex items-center gap-3 text-xs font-semibold uppercase text-[#CDBB7E]`}>
              <span aria-hidden className="h-px w-10 flex-none bg-[#9B8740]" />
              {HERO.eyebrow}
            </p>
            <h1 className={`${h} mt-5 text-4xl font-bold italic leading-[1.1] sm:text-6xl`}>สมาคมกีฬาฟุตบอลแห่งประเทศไทย</h1>
            <p className={`${h} mt-2 text-xl font-medium text-white/75 sm:text-2xl`}>ในพระบรมราชูปถัมภ์</p>
            <p className="mt-5 max-w-xl leading-relaxed text-white/80">{HERO.lead}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/highlights" className={`${h} inline-flex h-12 items-center gap-2 rounded-md bg-[#9B8740] px-6 text-sm font-semibold uppercase text-[#051A2B] transition-colors hover:bg-[#B19C55]`}>
                ข่าวสารและประกาศล่าสุด <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/competitions" className={`${h} inline-flex h-12 items-center gap-2 rounded-md px-6 text-sm font-semibold uppercase text-white ring-1 ring-white/50 transition-colors hover:bg-white hover:text-[#082941]`}>
                โปรแกรมการแข่งขันและทีมชาติ <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <dl className="mt-12 grid grid-cols-3 border-t border-white/15 pt-6">
              {HERO.facts.map((f, i) => (
                <div key={f.l} className={`flex flex-col-reverse justify-end ${i ? "border-l border-white/15 pl-3 sm:pl-6" : "pr-3 sm:pr-4"}`}>
                  <dt className="mt-1 text-xs text-white/60 sm:text-sm">{f.l}</dt>
                  <dd className={`${h} whitespace-nowrap text-xl font-bold italic text-[#CDBB7E] sm:text-4xl`}>{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        {/* Match Hub — ยังไม่มีข้อมูลนัดแข่ง/รายชื่อ: ขึ้นรอประกาศ แต่กดไปหน้าการแข่งขันได้ */}
        <div className="border-t border-white/10 bg-[#051A2B]/85 backdrop-blur-sm">
          <div className="mx-auto grid max-w-7xl divide-y divide-white/10 px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0">
            <HubLink href="/competitions?tab=competitions" k="Match Hub • Next Fixture" v="โปรแกรมทีมชาติไทย" note="รอประกาศ" />
            <HubLink href="/competitions?tab=teams" k="National Squad Spotlight" v="รายชื่อนักฟุตบอลทีมชาติไทย" note="รอประกาศ" />
            <HubLink href={THAI_LEAGUE_URL} external k="Thai League" v="โปรแกรม ผลการแข่งขัน ตารางคะแนน" note="thaileague.co.th" />
          </div>
        </div>
        <p className={`${h} bg-[#051A2B] py-2 text-center text-[10px] font-semibold uppercase text-white/35`}>{HERO.footnote}</p>
      </section>

      {/* ===== 01 ไฮไลต์: ข่าวเด่น + ประเด็นสำคัญ + ลิงก์ด่วน ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <SectionHead id="highlights" />
        {!lead ? (
          <p className="mt-8 text-slate-500">ยังไม่มีข่าวประกาศ</p>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <Link href={`/news/${lead.id}`} className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-lg bg-[#0C3A5D] p-6 text-white sm:min-h-[28rem] sm:p-8 lg:col-span-8">
              {lead.imageUrl && <Image src={lead.imageUrl} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105" />}
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#082941] via-[#082941]/55 to-transparent" />
              <p className={`${h} text-[11px] font-semibold uppercase text-white/80`}>
                <span className="mr-2 rounded-sm bg-[#9B8740] px-1.5 py-0.5 text-[#051A2B]">News Update</span>
                {lead.date}
              </p>
              <h3 className={`${h} mt-3 max-w-2xl text-2xl font-bold italic leading-snug sm:text-[2rem]`}>{lead.title}</h3>
              <span className={`${h} mt-5 inline-flex items-center gap-1.5 text-sm font-semibold uppercase text-[#CDBB7E]`}>
                อ่านข่าว <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
            <div className="flex flex-col gap-6 lg:col-span-4">
              <div>
                <p className={`${h} border-b-2 border-[#0C3A5D] pb-2 text-sm font-bold uppercase italic text-[#0C3A5D]`}>News Highlight · ประเด็นสำคัญประจำสัปดาห์</p>
                <ul className="divide-y divide-[#E6E1D3]">
                  {rest.slice(0, 3).map((n) => (
                    <li key={n.id}>
                      <Link href={`/news/${n.id}`} className="group flex gap-3 py-4">
                        <span className="relative h-16 w-24 flex-none overflow-hidden rounded-md bg-[#0C3A5D]">
                          {n.imageUrl && <Image src={n.imageUrl} alt="" fill sizes="96px" className="object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs text-slate-500">{n.date}</span>
                          <span className="mt-0.5 line-clamp-2 block font-semibold leading-snug text-[#0C3A5D] group-hover:underline">{n.title}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {rest.length === 0 && <li className="py-4 text-sm text-slate-500">ประเด็นสำคัญถัดไปจะแสดงที่นี่</li>}
                </ul>
              </div>
              <div className="mt-auto rounded-lg bg-[#0C3A5D] p-5 text-white">
                <p className={`${h} flex items-center gap-2 text-xs font-semibold uppercase text-[#CDBB7E]`}>
                  <span aria-hidden className="h-px w-6 bg-[#9B8740]" />
                  Quick links · ลิงก์ด่วน
                </p>
                <ul className="mt-2 divide-y divide-white/10">
                  {QUICK_LINKS.map((q) => (
                    <li key={q.label}>
                      <a href={q.href} {...(q.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex items-center justify-between gap-3 py-3 font-semibold transition-colors hover:text-[#CDBB7E]">
                        {q.label}
                        {q.external ? <ArrowUpRight className="h-4 w-4 flex-none text-[#CDBB7E]" /> : <ArrowRight className="h-4 w-4 flex-none text-[#CDBB7E] transition-transform group-hover:translate-x-1" />}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ===== 02 ข่าวสาร ===== */}
      <section className="bg-[#F6F4EE]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="news" />
          <div className="mt-6">
            <NewsHub items={news.slice(0, 6)} />
          </div>
        </div>
      </section>

      {/* ===== 03 การแข่งขัน · ทีมชาติ · การอบรม · ใบอนุญาต: การ์ด 4 ใบ ===== */}
      <section className="bg-[#0C3A5D] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="competitions" dark />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DIRECTORY.map((t, i) => {
              const Icon = DIRECTORY_ICONS[t.key] ?? Trophy;
              return (
                <div key={t.key} className="flex flex-col rounded-lg bg-white/5 p-6 ring-1 ring-white/10 transition-shadow hover:ring-[#9B8740]">
                  <div className="flex items-start justify-between">
                    <span className={`${h} text-4xl font-bold italic leading-none text-[#CDBB7E]`}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#CDBB7E]">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <p className={`${h} mt-6 text-[11px] font-semibold uppercase text-white/50`}>{t.eyebrow}</p>
                  <h3 className={`${h} mt-1 text-2xl font-bold italic leading-snug`}>{t.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{t.desc}</p>
                  <ul className="mt-5 flex-1 space-y-3 border-t border-white/10 pt-4 text-sm">
                    {t.rows.map((r) => (
                      <li key={r.title}>
                        {r.href ? (
                          <a href={r.href} {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex items-start gap-2.5 font-semibold hover:text-[#CDBB7E]">
                            <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[#9B8740]" />
                            <span className="flex-1">{r.title}</span>
                            {r.external ? <ArrowUpRight className="mt-0.5 h-4 w-4 flex-none" /> : <ArrowRight className="mt-0.5 h-4 w-4 flex-none" />}
                          </a>
                        ) : (
                          <span className="flex items-start gap-2.5 font-semibold text-white/85">
                            <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[#9B8740]" />
                            <span className="flex-1">{r.title}</span>
                            {r.badge === "รอประกาศ" && <span className="flex-none text-[11px] font-medium text-white/45">รอประกาศ</span>}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  <Link href={`/competitions?tab=${t.key}`} className={`${h} mt-6 inline-flex items-center gap-1.5 self-start text-sm font-semibold uppercase text-[#CDBB7E] hover:underline`}>
                    ดูรายละเอียด <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== 04 ชุดแข่งขัน + ผู้สนับสนุนแคมเปญ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <SectionHead id="jersey" />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <Link href="/jersey" className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-lg bg-[#0C3A5D] p-7 text-white sm:p-9 lg:col-span-5">
            {/* ลายเส้นทแยงสีทอง (ยังไม่มีภาพแบนเนอร์จริง) */}
            <span aria-hidden className="absolute inset-0 -z-10" style={{ backgroundImage: "repeating-linear-gradient(135deg, rgba(155,135,64,0.18) 0 2px, transparent 2px 26px)" }} />
            <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#0C3A5D] via-[#0C3A5D]/70 to-transparent" />
            <span aria-hidden className={`${h} absolute -right-2 top-5 -z-10 text-7xl font-extrabold uppercase italic leading-none text-white/10 sm:text-8xl`}>Thailand</span>
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[#9B8740]" />
            <p className={`${h} text-xs font-semibold uppercase text-[#CDBB7E]`}>Jersey Campaign</p>
            <p className={`${h} mt-2 text-3xl font-bold italic leading-tight sm:text-4xl`}>แคมเปญชุดแข่งขันทีมชาติไทยและผู้สนับสนุน</p>
            <p className="mt-3 text-sm text-white/65">ภาพแบนเนอร์แคมเปญ — เร็วๆ นี้</p>
            <span className={`${h} mt-6 inline-flex items-center gap-1.5 text-sm font-semibold uppercase text-[#CDBB7E]`}>
              ดูแคมเปญ <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
          <div className="lg:col-span-7">
            <p className={`${h} border-b-2 border-[#0C3A5D] pb-2 text-sm font-bold uppercase italic text-[#0C3A5D]`}>List of supporters · รายชื่อผู้สนับสนุนแคมเปญ</p>
            <ul className="divide-y divide-[#E6E1D3]">
              {SUPPORTERS.map((s, i) => (
                <li key={s.name} className="flex items-center gap-4 py-4">
                  <span className={`${h} w-8 flex-none text-xl font-bold italic text-[#9B8740]`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[#0C3A5D]">{s.name}</span>
                    <span className="block text-sm text-slate-500">{s.role}</span>
                  </span>
                  <span className={`${h} flex-none rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#7D6B2C] ring-1 ring-[#9B8740]/45`}>{s.tag}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== 05 FIFA Congress ===== */}
      <section className="bg-[#082941] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className={`${h} flex items-center gap-3 text-xs font-semibold uppercase text-[#CDBB7E]`}>
              <span aria-hidden className="h-px w-10 flex-none bg-[#9B8740]" />
              {section("fifa").no} · FIFA Congress • International Relations
            </p>
            <h2 className={`${h} mt-3 text-3xl font-bold italic leading-tight sm:text-4xl`}>ฟีฟ่าคองเกรส (FIFA Congress) และความร่วมมือระดับนานาชาติ</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-white/75">{FIFA_TEXT}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href="/fifa-congress" className={`${h} inline-flex h-12 items-center gap-2 rounded-md bg-[#9B8740] px-6 text-sm font-semibold uppercase text-[#051A2B] transition-colors hover:bg-[#B19C55]`}>
                รายละเอียด <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="text-sm text-white/50">รายงานฉบับเต็ม — เร็วๆ นี้</span>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 lg:col-span-6">
            {FIFA_FOCUS.map((f, i) => (
              <li key={f.en} className="rounded-lg bg-white/5 p-5 ring-1 ring-white/10 sm:p-6">
                <span className={`${h} text-2xl font-bold italic text-[#CDBB7E]`}>{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-4 font-semibold leading-snug">{f.th}</p>
                <p className={`${h} mt-0.5 text-[11px] font-semibold uppercase text-white/45`}>{f.en}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 06 เกี่ยวกับสมาคม + สภากรรมการ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <SectionHead id="about" />
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-lg leading-relaxed text-slate-700">{ABOUT.lead}</p>
            <dl className="mt-6 divide-y divide-[#E6E1D3] border-y border-[#E6E1D3]">
              {ABOUT.facts.map((f) => (
                <div key={f.k} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-500">{f.k}</dt>
                  <dd className="text-right font-semibold text-[#0C3A5D]">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:col-span-7">
            <p className={`${h} border-b-2 border-[#0C3A5D] pb-2 text-sm font-bold uppercase italic text-[#0C3A5D]`}>Board · สภากรรมการ</p>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2">
              {COMMITTEE.map((p) => (
                <li key={p.name} className="border-l-2 border-[#9B8740] pl-4">
                  <p className={`${h} text-lg font-bold italic leading-snug text-[#0C3A5D]`}>{p.name}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#7D6B2C]">{p.role}</p>
                </li>
              ))}
            </ul>
            <p className={`${h} mt-8 border-b-2 border-[#0C3A5D] pb-2 text-sm font-bold uppercase italic text-[#0C3A5D]`}>Department · ฝ่ายงาน</p>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {DEPARTMENTS.map((d) => (
                <li key={d.name} className="border-b border-[#E6E1D3] py-3 text-sm">
                  <span className="font-semibold text-[#0C3A5D]">{d.name}</span>
                  <span className="block text-slate-500">{d.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== 07 เอกสาร ===== */}
      <section className="bg-[#F6F4EE]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <SectionHead id="documents" />
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {DOCUMENTS.map((d) => (
              <li key={d.code} className="flex items-center gap-4 rounded-lg bg-white p-4 ring-1 ring-[#E6E1D3]">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-md bg-[#0C3A5D] text-[#CDBB7E]">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`${h} block text-[11px] font-semibold uppercase text-[#7D6B2C]`}>
                    {d.code} · {d.type}
                  </span>
                  <span className="block text-sm font-semibold leading-snug text-[#0C3A5D]">{d.title}</span>
                </span>
                <span className="flex-none rounded-sm bg-[#F6F4EE] px-2 py-0.5 text-xs font-semibold text-slate-500">เร็วๆ นี้</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 08 ผู้สนับสนุนอย่างเป็นทางการ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <SectionHead id="sponsors" />
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
          {SPONSORS.map((s) => (
            <li key={s.name} className="relative aspect-16/7 overflow-hidden rounded-md ring-1 ring-[#E6E1D3] transition-transform hover:-translate-y-0.5">
              <Image src={s.logo} alt={s.name} fill sizes="(min-width: 768px) 15rem, 50vw" className="object-cover" />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// หัวข้อแต่ละส่วน: แถบทองนำ + เลขหมวด/ชื่ออังกฤษสีทอง + ชื่อตัวหนาเอียง · "ดูทั้งหมด" ชิดขวา ไปหน้าของหมวดนั้น
function SectionHead({ id, dark = false }: { id: SectionId; dark?: boolean }) {
  const s = section(id);
  return (
    <div className={`flex items-end justify-between gap-4 border-b pb-4 ${dark ? "border-white/20" : "border-[#0C3A5D]/15"}`}>
      <div className="flex items-stretch gap-3">
        <span className="w-1.5 flex-none rounded-sm bg-[#9B8740]" />
        <div>
          <p className={`${h} text-[11px] font-semibold uppercase ${dark ? "text-[#CDBB7E]" : "text-[#7D6B2C]"}`}>
            {s.no} · {s.en}
          </p>
          <h2 className={`${h} text-3xl font-bold italic leading-tight sm:text-4xl ${dark ? "text-white" : "text-[#0C3A5D]"}`}>{s.th}</h2>
        </div>
      </div>
      <Link href={s.href} className={`${h} group inline-flex flex-none items-center gap-1.5 text-sm font-semibold uppercase hover:underline ${dark ? "text-white" : "text-[#0C3A5D]"}`}>
        ดูทั้งหมด <ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 ${dark ? "text-[#CDBB7E]" : "text-[#9B8740]"}`} />
      </Link>
    </div>
  );
}

// ช่องใน Match Hub — กดได้ทุกช่อง
function HubLink({ href, k, v, note, external = false }: { href: string; k: string; v: string; note: string; external?: boolean }) {
  const inner = (
    <>
      <span className="min-w-0">
        <span className={`${h} block text-[11px] font-semibold uppercase text-white/50`}>{k}</span>
        <span className="block font-semibold transition-colors group-hover:text-[#CDBB7E]">{v}</span>
        <span className="mt-0.5 block text-xs text-[#CDBB7E]/80">{note}</span>
      </span>
      {external ? (
        <ArrowUpRight className="h-5 w-5 flex-none text-[#CDBB7E]" />
      ) : (
        <ArrowRight className="h-5 w-5 flex-none text-[#CDBB7E] transition-transform group-hover:translate-x-1" />
      )}
    </>
  );
  const cls = "group flex items-center justify-between gap-4 py-5 md:px-6 md:first:pl-0 md:last:pr-0";
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}
