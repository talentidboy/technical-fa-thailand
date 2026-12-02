import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, Flag, Newspaper, Shield, Trophy } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { accent, display, mono } from "@/components/typefaces/editorial";
import { COVER_URL } from "@/lib/brand";
import { coachCentreBg, g15Bg, grassrootsBg, playAndLearnBg, talentIdBg } from "@/lib/section-images";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem } from "@/lib/news";
import { FAQ, SECTIONS, THAI_LEAGUE_URL, faMeta } from "@/lib/fa-home";

export const metadata = faMeta({
  description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — ข่าวสาร การแข่งขัน ทีมชาติไทย การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และเอกสารของสมาคมฯ",
  path: "/",
});

// ข่าวล่าสุดอัปเดตทุก 5 นาที (หน้านี้ไม่อ่านคุกกี้ จึงเป็นหน้าแคชได้)
export const revalidate = 300;

const h = display.className;
const m = mono.className;
const a = accent.className;

const GATEWAYS = [
  { no: "01", th: "ฝ่ายเทคนิค", en: "Technical", text: "ศูนย์อบรมผู้ฝึกสอน อคาเดมี G15 ฟุตบอลรากหญ้า และงานพัฒนาทั้งหมด", href: "/technical", icon: Shield },
  { no: "02", th: "ไทยลีก", en: "Thai League", text: "โปรแกรม ผลการแข่งขัน และตารางคะแนนลีกอาชีพ T1 · T2 · T3", href: THAI_LEAGUE_URL, external: true, icon: Trophy },
  { no: "03", th: "ทีมชาติไทย", en: "National Teams", text: "ทีมชาติไทยทุกรุ่น ฟุตบอลหญิง ฟุตซอล และฟุตบอลชายหาด", icon: Flag },
  { no: "04", th: "ข่าวสาร", en: "News", text: "ข่าวและประกาศล่าสุดของสมาคมฯ แยกตามหมวดหมู่", href: "/news", icon: Newspaper },
];

// หน้าแรก FA Thailand — ผสมแนวทางจากเว็บต้นแบบ 4 แบบ (ไม่ใช้ชื่อ ข้อความ หรือภาพของต้นแบบ):
// ภาพหลักกรอบมนเต็มจอ + เมนูแคปซูลลอย + ป้ายข้อมูลลอย · 4 เส้นทางเข้าแบบการ์ดมีเลข · แกลเลอรีภาพแบบช่องโปร่ง · แถบไล่สีแดง-ส้ม
// · รายการหมวดแบบเส้นบาง (กดแล้วไปหน้านั้น) · แผงตัวเลขสีเข้ม · ข่าวล่าสุด · Match Hub แบบแบ่งซ้าย-ขวา · คำถามที่พบบ่อย · ส่วนชวนปิดท้ายแบ่งครึ่ง
export default async function FaThailandHome() {
  const latest = (await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 3 })).map(toNewsItem);

  return (
    <>
      {/* ===== ภาพหลัก — เลื่อนขึ้นไปอยู่ใต้เมนูแคปซูล ===== */}
      <section className="-mt-[4.25rem] px-3 sm:px-5">
        <div className="relative isolate mx-auto flex min-h-[calc(100svh-0.75rem)] max-w-[1600px] flex-col overflow-hidden rounded-[28px] bg-[#0B1A2B] text-[#F2EDE4]">
          <Image src={COVER_URL} alt="อาคาร House of Thai Football สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="100vw" className="-z-30 object-cover object-[62%_center]" />
          {/* ปรับโทนภาพเป็นแสงสนามยามเย็น: ฟ้าเข้มด้านบน → อุ่นด้านล่าง */}
          <div className="absolute inset-0 -z-20 bg-linear-to-b from-[#0B1A2B]/85 via-[#0B1A2B]/30 to-[#2A1206]/90" />
          <div className="absolute inset-0 -z-20 bg-linear-to-r from-[#0B1A2B]/70 via-transparent to-transparent" />
          {/* เส้นตารางบาง + แผ่นไล่สีกับโลโก้ + ป้ายข้อมูลลอย (จอใหญ่) */}
          <div aria-hidden className="absolute inset-y-0 right-[24%] -z-10 hidden w-px bg-white/15 lg:block" />
          <div aria-hidden className="absolute inset-y-0 right-[8%] -z-10 hidden w-px bg-white/15 lg:block" />
          <div aria-hidden className="absolute inset-x-0 top-[30%] -z-10 hidden h-px bg-white/15 lg:block" />
          <div aria-hidden className="absolute inset-x-0 top-[68%] -z-10 hidden h-px bg-white/15 lg:block" />
          <div className="absolute right-[8%] top-[30%] -z-10 hidden h-[38%] w-[16%] items-center justify-center bg-linear-to-br from-[#D9342B] via-[#F0712B] to-[#FFB547] lg:flex">
            <BrandLogo tone="white" className="h-16 xl:h-20" />
          </div>
          <Chip className="right-[25%] top-[21%]" k="Founded" v="พ.ศ. 2459 · 1916" />
          <Chip className="right-[25%] top-[70%]" k="Member of" v="FIFA · AFC" />
          <Chip className="right-[9%] top-[70%]" k="Three codes" v="ฟุตบอล · ฟุตซอล · ชายหาด" />

          <div className="flex flex-1 flex-col px-6 pb-8 pt-32 sm:px-12 sm:pb-12 sm:pt-40">
            <p className={`${m} text-[11px] font-bold uppercase tracking-[0.24em] text-[#F2EDE4]/75`}>The Football Association of Thailand · Est. 1916</p>
            <h1 className={`${h} mt-6 text-[clamp(2.8rem,7vw,6.75rem)] font-medium leading-[1.08] tracking-tight`}>
              สมาคมกีฬาฟุตบอล
              <br />
              แห่งประเทศไทย
            </h1>
            <p className={`${a} mt-3 text-[clamp(1.4rem,2.6vw,2.25rem)] italic text-[#FFC9A8]`}>the home of Thai football, since 1916</p>

            <div className="mt-auto flex flex-col gap-6 pt-14 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-md text-[15px] leading-relaxed text-[#F2EDE4]/80">
                ในพระบรมราชูปถัมภ์ — กำกับดูแลฟุตบอล ฟุตซอล และฟุตบอลชายหาด ทีมชาติไทยทุกรุ่นอายุ การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และการพัฒนาเยาวชนทั่วประเทศ
              </p>
              <div className="flex flex-none flex-wrap gap-2">
                <Link href="/highlights" className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold ring-1 ring-white/25 backdrop-blur hover:bg-white/20">
                  ข่าวล่าสุด
                </Link>
                <a href="#gateways" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#17130E] hover:bg-[#FFC9A8]">
                  เลือกเส้นทาง <ArrowDown className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 4 เส้นทางเข้า ===== */}
      <section id="gateways" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
        <div className="text-center">
          <Kicker>Gateways — 04</Kicker>
          <h2 className={`${h} mt-4 text-[clamp(2.25rem,5vw,4.25rem)] font-medium leading-[1.1]`}>เลือกเส้นทางของคุณ</h2>
          <p className={`${a} mt-1 text-2xl italic text-[#D9342B] sm:text-3xl`}>four ways into Thai football</p>
        </div>
        <ol className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GATEWAYS.map((g) => {
            const Icon = g.icon;
            const body = (
              <>
                <span className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F2EDE4] text-[#17130E] transition-colors group-hover:bg-white/10 group-hover:text-[#F2EDE4]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className={`${m} text-xs font-bold text-[#17130E]/35 group-hover:text-[#F2EDE4]/45`}>{g.no}</span>
                </span>
                <span className={`${h} mt-10 text-3xl font-medium`}>{g.th}</span>
                <span className={`${m} text-[10px] font-bold uppercase tracking-[0.2em] text-[#17130E]/45 group-hover:text-[#F2EDE4]/50`}>{g.en}</span>
                <span className="mt-4 text-sm leading-relaxed text-[#17130E]/60 group-hover:text-[#F2EDE4]/70">{g.text}</span>
                <span className="mt-auto pt-8 text-sm font-semibold">
                  {g.href ? (
                    <span className="inline-flex items-center gap-1.5 text-[#D9342B] group-hover:text-[#FFC9A8]">
                      {g.external ? "ไปเว็บไซต์" : "เข้าสู่หน้า"} {g.external ? <ArrowUpRight className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#F2EDE4] px-3 py-1 text-xs text-[#17130E]/55">กำลังจัดทำ</span>
                  )}
                </span>
              </>
            );
            const cls = "group flex h-full min-h-80 flex-col rounded-[22px] bg-white p-6 ring-1 ring-[#17130E]/10 transition-colors sm:p-7";
            return (
              <li key={g.no}>
                {!g.href ? (
                  <div className={cls}>{body}</div>
                ) : g.external ? (
                  <a href={g.href} target="_blank" rel="noopener noreferrer" className={`${cls} hover:bg-[#17130E] hover:text-[#F2EDE4]`}>
                    {body}
                  </a>
                ) : (
                  <Link href={g.href} className={`${cls} hover:bg-[#17130E] hover:text-[#F2EDE4]`}>
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* ===== แกลเลอรีภาพแบบช่องโปร่ง ===== */}
      <section className="border-t border-[#17130E]/10">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Kicker>On the pitch</Kicker>
            <h2 className={`${h} mt-4 text-[clamp(2.25rem,5vw,4.25rem)] font-medium leading-[1.1]`}>ฟุตบอลไทย ทุกระดับ</h2>
          </div>
          <p className="text-[15px] leading-relaxed text-[#17130E]/65 lg:col-span-5">ตั้งแต่เด็กที่เพิ่งเริ่มเตะบอล เยาวชนที่ถูกค้นพบ ผู้ฝึกสอนที่ผ่านการอบรม ไปจนถึงทีมชาติ — งานของสมาคมฯ ครอบคลุมทุกช่วงของเส้นทางฟุตบอลไทย</p>
        </div>
        <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 sm:pb-32">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-[#17130E]/10 ring-1 ring-[#17130E]/10 lg:grid-cols-4 lg:grid-rows-[repeat(3,15rem)]">
            <PhotoCell src={talentIdBg} caption="Talent ID · ค้นหานักฟุตบอลเยาวชน" className="col-span-2 aspect-4/3 lg:col-span-2 lg:row-span-2 lg:aspect-auto" sizes="(min-width: 1024px) 40vw, 100vw" pos="object-[50%_70%]" />
            <EmptyCell className="hidden lg:flex" label="01 / Youth" />
            <PhotoCell src={coachCentreBg} caption="การอบรมผู้ฝึกสอน AFC" className="aspect-square lg:aspect-auto" sizes="(min-width: 1024px) 20vw, 50vw" />
            <PhotoCell src={g15Bg} caption="G15 Women's Football Series" className="aspect-square lg:row-span-2 lg:aspect-auto" sizes="(min-width: 1024px) 20vw, 50vw" pos="object-[45%_center]" />
            <EmptyCell className="hidden lg:flex" label="02 / Every level" text="เด็ก · เยาวชน · ผู้ฝึกสอน · ทีมชาติ" />
            <PhotoCell src={grassrootsBg} caption="ฟุตบอลรากหญ้า" className="col-span-2 aspect-video lg:aspect-auto" sizes="(min-width: 1024px) 40vw, 100vw" />
            <EmptyCell className="hidden lg:flex" label="03 / Nationwide" />
          </div>
        </div>
      </section>

      {/* ===== แถบไล่สีแดง-ส้ม ===== */}
      <section className="px-3 sm:px-5">
        <div className="mx-auto max-w-[1600px] rounded-[28px] bg-linear-to-b from-[#B92720] via-[#D9342B] to-[#F0712B] px-6 py-28 text-center text-[#FFF6EC] sm:py-36">
          <p className={`${m} text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFF6EC]/75`}>Our mission</p>
          <h2 className={`${h} mx-auto mt-5 max-w-4xl text-[clamp(2.4rem,5.6vw,5rem)] font-medium leading-[1.1]`}>
            ยกระดับฟุตบอลไทย
            <br />
            อย่างยั่งยืน
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base font-medium leading-relaxed text-[#FFF6EC]/90">ยกระดับมาตรฐานฟุตบอล ฟุตซอล และฟุตบอลชายหาดไทย ครอบคลุมทีมชาติไทยทุกรุ่นอายุ การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร และโครงการพัฒนาเยาวชนทั่วประเทศ</p>
          <Link href="/about" className="mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-[#FFF6EC] px-6 text-sm font-semibold text-[#17130E] hover:bg-white">
            เกี่ยวกับสมาคมฯ <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ===== ทุกหมวด: รายการเส้นบาง กดแล้วไปหน้านั้น ===== */}
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Kicker>Explore — 09</Kicker>
            <h2 className={`${h} mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)] font-medium leading-[1.1]`}>ทุกเรื่องของสมาคมฯ</h2>
            <p className={`${a} mt-1 text-2xl italic text-[#D9342B]`}>nine pages, one association</p>
          </div>
        </div>
        <ul className="border-t border-[#17130E]/15 lg:col-span-8">
          {SECTIONS.map((s) => (
            <li key={s.id} className="border-b border-[#17130E]/15">
              <Link href={s.href} className="group grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-6 sm:grid-cols-[3rem_minmax(0,0.9fr)_minmax(0,1.1fr)_auto]">
                <span className={`${m} text-xs font-bold text-[#17130E]/35 group-hover:text-[#D9342B]`}>{s.no}</span>
                <span className="text-lg font-semibold group-hover:text-[#D9342B]">{s.th}</span>
                <span className="col-start-2 text-sm leading-relaxed text-[#17130E]/55 sm:col-start-auto">{s.desc}</span>
                <ArrowRight className="col-start-3 row-start-1 h-5 w-5 self-center text-[#17130E]/30 transition-transform group-hover:translate-x-1 group-hover:text-[#17130E] sm:col-start-auto sm:row-start-auto" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== แผงตัวเลขสีเข้ม ===== */}
      <section className="px-3 sm:px-5">
        <div className="mx-auto max-w-[1600px] rounded-[28px] bg-[#17130E] px-6 py-16 text-[#F2EDE4] sm:px-12 sm:py-20">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 lg:grid-cols-4">
            {[
              { v: "1916", l: "ปีที่ก่อตั้งสมาคมฯ (พ.ศ. 2459)" },
              { v: "FIFA", l: "สมาชิกสหพันธ์ฟุตบอลนานาชาติ" },
              { v: "AFC", l: "สมาชิกสมาพันธ์ฟุตบอลแห่งเอเชีย" },
              { v: "3", l: "ฟุตบอล · ฟุตซอล · ฟุตบอลชายหาด" },
            ].map((s, i) => (
              <div key={s.v} className={`flex flex-col-reverse px-4 sm:px-8 ${i % 2 ? "border-l border-[#F2EDE4]/15" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
                <dt className="mt-3 text-sm text-[#F2EDE4]/55">{s.l}</dt>
                <dd className={`${h} text-5xl font-medium sm:text-7xl`}>{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ===== ข่าวล่าสุด ===== */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker>Latest</Kicker>
            <h2 className={`${h} mt-4 text-[clamp(2.25rem,5vw,4.25rem)] font-medium leading-[1.1]`}>ข่าวล่าสุด</h2>
            <p className={`${a} mt-1 text-2xl italic text-[#D9342B]`}>from the association</p>
          </div>
          <Link href="/news" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#17130E] px-6 text-sm font-semibold text-white hover:bg-[#D9342B]">
            ข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {latest.length === 0 ? (
          <p className="mt-12 text-sm text-[#17130E]/55">ยังไม่มีข่าวประกาศ</p>
        ) : (
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((n, i) => (
              <Link key={n.id} href={`/news/${n.id}`} className={`group flex flex-col rounded-[22px] p-3 ring-1 ring-[#17130E]/10 transition-colors hover:ring-[#17130E]/30 ${["bg-white", "bg-[#FFF6EC]", "bg-[#EEF1F7]"][i % 3]}`}>
                <div className="relative aspect-16/10 overflow-hidden rounded-[14px] bg-[#14213D]">
                  {n.imageUrl && <Image src={n.imageUrl} alt="" fill sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                </div>
                <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
                  <p className="flex flex-wrap items-center gap-2 text-xs text-[#17130E]/55">
                    <span className="rounded-full bg-[#17130E]/5 px-2.5 py-0.5 font-semibold text-[#17130E]/70">{n.tag ?? "ข่าวสาร"}</span>
                    {n.date}
                  </p>
                  <h3 className={`${h} mt-3 line-clamp-3 text-xl font-medium leading-snug`}>{n.title}</h3>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-[#D9342B]">
                    อ่านต่อ <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ===== Match Hub — แบ่งซ้าย-ขวา ===== */}
      <section className="border-y border-[#17130E]/10 bg-[#EAE3D7]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-24 sm:px-8 sm:py-28 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className={`${m} text-[11px] font-bold uppercase tracking-[0.24em] text-[#D9342B]`}>Match Hub — National Team</p>
            <p className={`${h} mt-4 text-[clamp(3.25rem,9vw,8rem)] font-medium leading-none tracking-tight`}>ทีมชาติไทย</p>
          </div>
          <div className="border-l-2 border-[#D9342B] pl-6 lg:col-span-5">
            <p className="text-[15px] leading-relaxed text-[#17130E]/70">โปรแกรมการแข่งขันและรายชื่อนักฟุตบอลทีมชาติไทยจะประกาศที่นี่เมื่อพร้อม — ระหว่างนี้ติดตามโปรแกรมและผลการแข่งขันลีกอาชีพได้ที่ไทยลีก</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#17130E] px-5 text-sm font-semibold text-white hover:bg-[#D9342B]">
                ไปเว็บไทยลีก <ArrowUpRight className="h-4 w-4" />
              </a>
              <Link href="/competitions?tab=teams" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold ring-1 ring-[#17130E]/10 hover:bg-[#F2EDE4]">
                ทีมชาติและเยาวชน
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== คำถามที่พบบ่อย ===== */}
      <section className="mx-auto max-w-3xl px-5 py-24 sm:py-32">
        <div className="text-center">
          <Kicker>FAQ</Kicker>
          <h2 className={`${h} mt-4 text-[clamp(2.25rem,5vw,4rem)] font-medium leading-[1.1]`}>คำถามที่พบบ่อย</h2>
          <p className={`${a} mt-1 text-2xl italic text-[#D9342B]`}>good to know</p>
        </div>
        <div className="mt-12 space-y-3">
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0} className="group rounded-[20px] bg-white px-6 ring-1 ring-[#17130E]/10 open:pb-6 sm:px-7">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full ring-1 ring-[#17130E]/15 transition-transform group-open:rotate-180">
                  <ChevronDown className="h-4 w-4" />
                </span>
              </summary>
              <p className="text-[15px] leading-relaxed text-[#17130E]/65">{f.a}</p>
              {f.external ? (
                <a href={f.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D9342B] hover:underline">
                  {f.link} <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : (
                <Link href={f.href} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D9342B] hover:underline">
                  {f.link} <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </details>
          ))}
        </div>
      </section>

      {/* ===== ส่วนชวนปิดท้าย — แบ่งครึ่ง ===== */}
      <section className="px-3 sm:px-5">
        <div className="mx-auto grid max-w-[1600px] overflow-hidden rounded-[28px] lg:grid-cols-2">
          <div className="flex min-h-[30rem] flex-col bg-[#14213D] p-8 text-[#F2EDE4] sm:p-14">
            <p className={`${m} text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFC9A8]`}>Join the game</p>
            <p className={`${h} mt-6 text-[clamp(2.5rem,5vw,4.5rem)] font-medium leading-[1.1]`}>
              ร่วมเดินหน้า
              <br />
              ฟุตบอลไทย
            </p>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#F2EDE4]/70">สอบถามข้อมูลการแข่งขัน การอบรม ใบอนุญาตสโมสร หรือร่วมงานกับสมาคมฯ — ติดต่อเจ้าหน้าที่ได้โดยตรง</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-10">
              <Link href="/contact" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#D9342B] px-6 text-sm font-semibold text-white hover:bg-[#B92720]">
                ติดต่อสมาคมฯ <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/technical" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#17130E] hover:bg-[#F2EDE4]">
                เข้าสู่ฝ่ายเทคนิค
              </Link>
            </div>
          </div>
          <div className="relative min-h-80">
            <Image src={playAndLearnBg} alt="เด็กหญิงในกิจกรรม Play and Learn ของสมาคมฯ" fill placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className={`${m} text-[11px] font-bold uppercase tracking-[0.24em] text-[#17130E]/55`}>{children}</p>;
}

// ป้ายข้อมูลลอยบนภาพหลัก (จอใหญ่)
function Chip({ k, v, className }: { k: string; v: string; className: string }) {
  return (
    <div className={`absolute hidden lg:block ${className}`}>
      <p className={`${m} text-[10px] font-bold uppercase tracking-[0.2em] text-[#F2EDE4]/60`}>{k}</p>
      <p className="mt-1 text-sm font-semibold text-[#F2EDE4]">{v}</p>
    </div>
  );
}

function PhotoCell({ src, caption, className, sizes, pos = "" }: { src: Parameters<typeof Image>[0]["src"]; caption: string; className: string; sizes: string; pos?: string }) {
  return (
    <figure className={`relative bg-[#F2EDE4] p-2 sm:p-3 ${className}`}>
      <div className="relative h-full w-full overflow-hidden rounded-[14px]">
        <Image src={src} alt={caption} fill placeholder="blur" sizes={sizes} className={`object-cover ${pos}`} />
      </div>
      <figcaption className="absolute bottom-5 left-5 rounded-full bg-[#F2EDE4]/90 px-3 py-1 text-xs font-semibold text-[#17130E] backdrop-blur sm:bottom-6 sm:left-6">{caption}</figcaption>
    </figure>
  );
}

function EmptyCell({ label, text, className }: { label: string; text?: string; className: string }) {
  return (
    <div className={`flex-col justify-between bg-[#F2EDE4] p-6 ${className}`}>
      <span className={`${m} text-[10px] font-bold uppercase tracking-[0.2em] text-[#17130E]/40`}>{label}</span>
      {text && <span className="text-sm leading-relaxed text-[#17130E]/55">{text}</span>}
    </div>
  );
}
