import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import { ContactForm, NewsHub } from "@/components/fa-home/Sections";
import { COVER_URL } from "@/lib/brand";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem } from "@/lib/news";
import { ABOUT, COMMITTEE, CONTACT, DEPARTMENTS, DIRECTORY, DOCUMENTS, FIFA_TEXT, HERO, SPONSORS, SUPPORTERS, THAI_LEAGUE_URL, faMeta, section, type SectionId } from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ข่าวสาร การแข่งขัน ทีมชาติไทย ชุดแข่งขัน เกี่ยวกับสมาคม เอกสาร และการติดต่อ",
  path: "/",
});

// ข่าวอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

const h = display.className;

// หน้าแรก FA Thailand (สมาคมฯ หลัก)
// เนื้อหา: ตามไฟล์ร่างของผู้ใช้ทุกส่วน (ข้อความอยู่ที่ src/lib/fa-home.ts) — ข่าวจากระบบจริง · ส่วนที่ไฟล์ร่างใช้ข้อมูลสมมติ (นัดแข่ง/รายชื่อนักเตะ) ขึ้น "รอประกาศ"
// ไม่แสดงหมวดย่อยของฝ่ายเทคนิค — มีแค่ทางเข้า /technical
// ดีไซน์: อิงเว็บสมาคมฟุตบอลฝรั่งเศส (fff.fr) ในแบบของเรา — หัวเว็บน้ำเงินเข้ม · ข่าวเด่นภาพใหญ่คู่รายการข่าว · หัวข้อมีแถบแดงนำ + "ดูทั้งหมด" ชิดขวา · บล็อกหมวดเรียงคอลัมน์
export default async function FaThailandHome() {
  const news = (await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 9 })).map(toNewsItem);
  const [lead, ...rest] = news;

  return (
    <>
      {/* ===== ส่วนบน ===== */}
      <section className="relative isolate overflow-hidden bg-[#04223A] text-white">
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-[46%] lg:block">
          <Image src={COVER_URL} alt="อาคาร House of Thai Football สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="46vw" className="object-cover object-[60%_center]" />
          <div className="absolute inset-0 bg-linear-to-r from-[#04223A] via-[#04223A]/40 to-transparent" />
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 sm:pt-16 lg:pb-16">
          <div className="max-w-2xl">
            <p className={`${h} text-xs font-semibold uppercase text-[#FF8C96]`}>{HERO.eyebrow}</p>
            <h1 className={`${h} mt-4 text-4xl font-bold italic leading-[1.1] sm:text-6xl`}>สมาคมกีฬาฟุตบอลแห่งประเทศไทย</h1>
            <p className={`${h} mt-2 text-xl font-medium text-white/75 sm:text-2xl`}>ในพระบรมราชูปถัมภ์</p>
            <p className="mt-5 max-w-xl leading-relaxed text-white/80">{HERO.lead}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/highlights" className={`${h} inline-flex h-12 items-center gap-2 rounded-md bg-[#D6001C] px-6 text-sm font-semibold uppercase text-white hover:bg-[#B00017]`}>
                ข่าวสารและประกาศล่าสุด <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/competitions" className={`${h} inline-flex h-12 items-center gap-2 rounded-md px-6 text-sm font-semibold uppercase text-white ring-1 ring-white/50 hover:bg-white hover:text-[#04223A]`}>
                โปรแกรมการแข่งขันและทีมชาติ <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <dl className="mt-12 grid grid-cols-3 border-t border-white/15 pt-6">
              {HERO.facts.map((f, i) => (
                <div key={f.l} className={`flex flex-col-reverse justify-end ${i ? "border-l border-white/15 pl-3 sm:pl-6" : "pr-3 sm:pr-4"}`}>
                  <dt className="mt-1 text-xs text-white/60 sm:text-sm">{f.l}</dt>
                  <dd className={`${h} whitespace-nowrap text-xl font-bold italic sm:text-4xl`}>{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        {/* Match Hub — ยังไม่มีข้อมูลนัดแข่ง/รายชื่อ: ขึ้นรอประกาศ */}
        <div className="border-t border-white/10 bg-[#021626]/90">
          <div className="mx-auto grid max-w-7xl divide-y divide-white/10 px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0">
            <HubCell k="Match Hub • Next Fixture" v="โปรแกรมทีมชาติไทย" note="รอประกาศ" />
            <HubCell k="National Squad Spotlight" v="รายชื่อนักฟุตบอลทีมชาติไทย" note="รอประกาศ" />
            <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 py-5 md:pl-6">
              <span>
                <span className={`${h} block text-[11px] font-semibold uppercase text-white/50`}>Thai League</span>
                <span className="font-semibold">โปรแกรม ผลการแข่งขัน ตารางคะแนน</span>
              </span>
              <ArrowUpRight className="h-5 w-5 flex-none text-white/60 group-hover:text-white" />
            </a>
          </div>
        </div>
        <p className={`${h} bg-[#021626] py-2 text-center text-[10px] font-semibold uppercase text-white/35`}>{HERO.footnote}</p>
      </section>

      {/* ===== 01 ไฮไลต์ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <SectionHead id="highlights" />
        {!lead ? (
          <p className="mt-8 text-slate-500">ยังไม่มีข่าวประกาศ</p>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <Link href={`/news/${lead.id}`} className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-lg bg-[#073C5E] p-6 text-white sm:min-h-[26rem] sm:p-8 lg:col-span-8">
              {lead.imageUrl && <Image src={lead.imageUrl} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105" />}
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#04223A] via-[#04223A]/50 to-transparent" />
              <p className={`${h} text-[11px] font-semibold uppercase text-white/80`}>
                <span className="mr-2 rounded-sm bg-[#D6001C] px-1.5 py-0.5 text-white">News Update</span>
                {lead.date}
              </p>
              <h3 className={`${h} mt-3 max-w-2xl text-2xl font-bold italic leading-snug sm:text-3xl`}>{lead.title}</h3>
            </Link>
            <div className="lg:col-span-4">
              <p className={`${h} border-b-2 border-[#073C5E] pb-2 text-sm font-bold uppercase italic text-[#073C5E]`}>News Highlight · ประเด็นสำคัญประจำสัปดาห์</p>
              <ul className="divide-y divide-[#E3E6EB]">
                {rest.slice(0, 4).map((n) => (
                  <li key={n.id}>
                    <Link href={`/news/${n.id}`} className="group flex gap-3 py-4">
                      <span className="relative h-16 w-24 flex-none overflow-hidden rounded-md bg-[#073C5E]">
                        {n.imageUrl && <Image src={n.imageUrl} alt="" fill sizes="96px" className="object-cover" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-slate-500">{n.date}</span>
                        <span className="mt-0.5 line-clamp-2 block font-semibold leading-snug text-[#073C5E] group-hover:underline">{n.title}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {rest.length === 0 && <li className="py-4 text-sm text-slate-500">ประเด็นสำคัญถัดไปจะแสดงที่นี่</li>}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* ===== 02 ข่าวสาร ===== */}
      <section className="bg-[#F2F4F7]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <SectionHead id="news" />
          <div className="mt-6">
            <NewsHub items={news.slice(0, 6)} />
          </div>
        </div>
      </section>

      {/* ===== 03 การแข่งขัน · ทีมชาติ · การอบรม · ใบอนุญาต ===== */}
      <section className="bg-[#073C5E] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <SectionHead id="competitions" dark />
          <div className="mt-8 grid gap-px overflow-hidden rounded-lg bg-white/15 sm:grid-cols-2 lg:grid-cols-4">
            {DIRECTORY.map((t) => (
              <div key={t.key} className="flex flex-col bg-[#073C5E] p-6">
                <p className={`${h} text-[11px] font-semibold uppercase text-[#FF8C96]`}>{t.eyebrow}</p>
                <h3 className={`${h} mt-2 text-xl font-bold italic leading-snug`}>{t.label}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{t.desc}</p>
                <ul className="mt-5 space-y-3 border-t border-white/15 pt-4 text-sm">
                  {t.rows.map((r) => (
                    <li key={r.title}>
                      {r.href ? (
                        <a href={r.href} {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex items-start justify-between gap-3 font-semibold hover:text-[#FF8C96]">
                          <span>{r.title}</span>
                          {r.external ? <ArrowUpRight className="mt-0.5 h-4 w-4 flex-none" /> : <ArrowRight className="mt-0.5 h-4 w-4 flex-none" />}
                        </a>
                      ) : (
                        <span className="flex items-start justify-between gap-3 font-semibold text-white/85">
                          <span>{r.title}</span>
                          <span className="flex-none rounded-sm bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/60">{r.badge}</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 04 ชุดแข่งขัน + ผู้สนับสนุน ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <SectionHead id="jersey" />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="flex min-h-72 flex-col justify-end rounded-lg bg-[#D6001C] p-7 text-white sm:p-9 lg:col-span-5">
            <p className={`${h} text-xs font-semibold uppercase text-white/75`}>Jersey Campaign</p>
            <p className={`${h} mt-2 text-3xl font-bold italic leading-tight sm:text-4xl`}>แคมเปญชุดแข่งขันทีมชาติไทยและผู้สนับสนุน</p>
            <p className="mt-3 text-sm text-white/80">Banner Home — ภาพแบนเนอร์แคมเปญจะแสดงที่นี่</p>
          </div>
          <div className="lg:col-span-7">
            <p className={`${h} border-b-2 border-[#073C5E] pb-2 text-sm font-bold uppercase italic text-[#073C5E]`}>List of supporters · รายชื่อผู้สนับสนุนแคมเปญ</p>
            <ul className="divide-y divide-[#E3E6EB]">
              {SUPPORTERS.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-4 py-3">
                  <span className="min-w-0">
                    <span className="block font-semibold text-[#073C5E]">{s.name}</span>
                    <span className="block text-sm text-slate-500">{s.role}</span>
                  </span>
                  <span className={`${h} flex-none text-[11px] font-semibold uppercase text-[#D6001C]`}>{s.tag}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== 05 FIFA Congress ===== */}
      <section className="bg-[#04223A] text-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <p className={`${h} text-xs font-semibold uppercase text-[#FF8C96]`}>FIFA Congress • International Relations</p>
            <h2 className={`${h} mt-2 text-3xl font-bold italic leading-tight sm:text-4xl`}>ฟีฟ่าคองเกรส (FIFA Congress) และความร่วมมือระดับนานาชาติ</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-white/75">{FIFA_TEXT}</p>
          </div>
          <div className="flex flex-wrap gap-2 lg:col-span-4 lg:justify-end">
            <span className={`${h} inline-flex h-12 items-center rounded-md bg-white/10 px-5 text-sm font-semibold uppercase text-white/55`}>อ่านรายงาน · เร็วๆ นี้</span>
            <Link href="/fifa-congress" className={`${h} inline-flex h-12 items-center gap-2 rounded-md px-5 text-sm font-semibold uppercase ring-1 ring-white/50 hover:bg-white hover:text-[#04223A]`}>
              รายละเอียด <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== 06 เกี่ยวกับสมาคม + สภากรรมการ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <SectionHead id="about" />
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="leading-relaxed text-slate-700">{ABOUT.lead}</p>
            <dl className="mt-6 divide-y divide-[#E3E6EB] border-y border-[#E3E6EB]">
              {ABOUT.facts.map((f) => (
                <div key={f.k} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-500">{f.k}</dt>
                  <dd className="text-right font-semibold text-[#073C5E]">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:col-span-7">
            <p className={`${h} border-b-2 border-[#073C5E] pb-2 text-sm font-bold uppercase italic text-[#073C5E]`}>Board · สภากรรมการ</p>
            <ul className="grid gap-px bg-[#E3E6EB] sm:grid-cols-2">
              {COMMITTEE.map((p) => (
                <li key={p.name} className="bg-white py-4 sm:odd:pr-5 sm:even:pl-5">
                  <p className={`${h} text-lg font-bold italic text-[#073C5E]`}>{p.name}</p>
                  <p className="text-sm font-semibold text-[#D6001C]">{p.role}</p>
                </li>
              ))}
            </ul>
            <p className={`${h} mt-6 border-b-2 border-[#073C5E] pb-2 text-sm font-bold uppercase italic text-[#073C5E]`}>Department · ฝ่ายงาน</p>
            <ul className="grid gap-x-5 sm:grid-cols-2">
              {DEPARTMENTS.map((d) => (
                <li key={d.name} className="border-b border-[#E3E6EB] py-3 text-sm">
                  <span className="font-semibold text-[#073C5E]">{d.name}</span>
                  <span className="block text-slate-500">{d.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== 07 เอกสาร ===== */}
      <section className="bg-[#F2F4F7]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <SectionHead id="documents" />
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {DOCUMENTS.map((d) => (
              <li key={d.code} className="flex items-center gap-4 rounded-lg bg-white p-4 ring-1 ring-[#E3E6EB]">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-md bg-[#F2F4F7] text-[#073C5E]">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`${h} block text-[11px] font-semibold uppercase text-[#D6001C]`}>
                    {d.code} · {d.type}
                  </span>
                  <span className="block text-sm font-semibold leading-snug text-[#073C5E]">{d.title}</span>
                </span>
                <span className="flex-none rounded-sm bg-[#F2F4F7] px-2 py-0.5 text-xs font-semibold text-slate-500">เร็วๆ นี้</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 08 ผู้สนับสนุนอย่างเป็นทางการ ===== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <SectionHead id="sponsors" />
        <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-[#E3E6EB] ring-1 ring-[#E3E6EB] sm:grid-cols-3 lg:grid-cols-6">
          {SPONSORS.map((s) => (
            <li key={s.name} className="flex min-h-32 flex-col items-center justify-center bg-white p-5 text-center">
              <span className={`${h} text-2xl font-bold uppercase italic text-[#073C5E]`}>{s.name}</span>
              <span className={`${h} mt-1 text-[11px] font-semibold uppercase text-slate-400`}>{s.role}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== 09 ติดต่อ ===== */}
      <section className="bg-[#F2F4F7]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <SectionHead id="contact" />
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="leading-relaxed text-slate-700">ติดต่อสอบถามข้อมูลด้านการแข่งขัน การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร แคมเปญชุดแข่งขัน หรือส่งข้อความถึงเจ้าหน้าที่ได้โดยตรง</p>
              <dl className="mt-6 space-y-4">
                <ContactRow k="Address" v={CONTACT.address} />
                <ContactRow k="Phone" v={CONTACT.phone} href={CONTACT.phoneHref} />
                <ContactRow k="Email" v={CONTACT.email} href={`mailto:${CONTACT.email}`} />
              </dl>
            </div>
            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// หัวข้อแต่ละส่วน: แถบแดงนำ + ชื่อตัวหนาเอียง + ชื่ออังกฤษเล็ก · "ดูทั้งหมด" ชิดขวา ไปหน้าของหมวดนั้น
function SectionHead({ id, dark = false }: { id: SectionId; dark?: boolean }) {
  const s = section(id);
  return (
    <div className={`flex items-end justify-between gap-4 border-b pb-4 ${dark ? "border-white/20" : "border-[#073C5E]/15"}`}>
      <div className="flex items-stretch gap-3">
        <span className="w-1.5 flex-none rounded-sm bg-[#D6001C]" />
        <div>
          <p className={`${h} text-[11px] font-semibold uppercase ${dark ? "text-white/60" : "text-slate-500"}`}>
            {s.no} · {s.en}
          </p>
          <h2 className={`${h} text-3xl font-bold italic leading-tight sm:text-4xl ${dark ? "text-white" : "text-[#073C5E]"}`}>{s.th}</h2>
        </div>
      </div>
      <Link href={s.href} className={`${h} inline-flex flex-none items-center gap-1.5 text-sm font-semibold uppercase hover:underline ${dark ? "text-white" : "text-[#D6001C]"}`}>
        ดูทั้งหมด <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function HubCell({ k, v, note }: { k: string; v: string; note: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-5 md:px-6 md:first:pl-0">
      <span>
        <span className={`${h} block text-[11px] font-semibold uppercase text-white/50`}>{k}</span>
        <span className="font-semibold">{v}</span>
      </span>
      <span className="flex-none rounded-sm bg-white/10 px-2 py-0.5 text-xs font-semibold text-white/65">{note}</span>
    </div>
  );
}

function ContactRow({ k, v, href }: { k: string; v: string; href?: string }) {
  return (
    <div>
      <dt className={`${h} text-[11px] font-semibold uppercase text-slate-500`}>{k}</dt>
      <dd className="mt-0.5 font-semibold text-[#073C5E]">
        {href ? (
          <a href={href} className="hover:text-[#D6001C] hover:underline">
            {v}
          </a>
        ) : (
          v
        )}
      </dd>
    </div>
  );
}
