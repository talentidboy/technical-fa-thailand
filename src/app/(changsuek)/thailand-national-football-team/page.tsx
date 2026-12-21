import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Trophy } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { Carousel, CountUp, FormGuide, HeroSlider, StatBar, Tabs, type HeroSlide } from "@/components/changsuek/CsMotion";
import { TeamPicker } from "@/components/changsuek/CsBrowse";
import { CsShell, CsTitle, FixtureRow, MatchCard, PlayerCard, csNewsHref, formOf, h, headCoach, nextOf, resultsOf } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { faCoaches, faNtNews, faNtUpdated, faTeams } from "@/lib/fa-cms/store";
import { faMeta, faNewsDate } from "@/lib/fa-home";
import { NT_MEN, NT_NEWS, NT_PLAYERS, NT_WOMEN } from "@/lib/nt-labels";

export const metadata = faMeta({
  title: "ฟุตบอลทีมชาติไทย ทุกชุด",
  description: "ฟุตบอลทีมชาติไทยทุกชุด ฟุตบอลชาย ฟุตบอลหญิง เยาวชน ฟุตซอล ฟุตบอลชายหาด: รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน ข่าว และทำเนียบหัวหน้าผู้ฝึกสอนตั้งแต่ พ.ศ. 2499",
  path: "/thailand-national-football-team",
  image: "/changsuek/crest.webp",
});

// คำนวณ "นัดถัดไป" ใหม่ทุกชั่วโมง
export const revalidate = 3600;

// ตัวเลขเด่นจากข่าวทางการของสมาคมฯ (อัปเดตตามข่าวล่าสุด)
const FACTS = {
  fifaRank: { v: 90, note: "ฟีฟ่า แรงกิ้ง พ.ย. 2569", href: csNewsHref("-tiZK") },
  kingsCup: { v: 17, note: "แชมป์คิงส์คัพ (ล่าสุด ครั้งที่ 52)", href: csNewsHref("2EqgF") },
};

// ฟุตบอลทีมชาติไทย (เดิมชื่อช้างศึก) — ศูนย์รวมทีมชาติไทยทุกชุด แบบเว็บสโมสรฟุตบอล (พื้นมืด ภาพใหญ่ เว้นช่องว่างโปร่ง เลขเสื้อตัวโต) พร้อมโมชัน
// ข้อมูล: หลังบ้านเว็บ FA Thailand (/fa-admin) — ค่าเริ่มต้น src/lib/changsuek.ts (ไฟล์รายชื่อของสมาคมฯ + Wikipedia) · ข่าว: ข่าวหมวดฟุตบอลชาย/หญิง ทีมชาติไทย
export default async function ChangsuekPage() {
  const [CS_TEAMS, CS_COACHES, news, CS_UPDATED] = await Promise.all([faTeams(), faCoaches(), faNtNews(), faNtUpdated()]);
  const today = new Date().toISOString().slice(0, 10);
  const men = CS_TEAMS.find((t) => t.key === "men")!;
  const next = nextOf(men, today)[0];
  const last = resultsOf(men)[0];
  const coach = CS_COACHES[CS_COACHES.length - 1];
  // สไลด์: เลือกข่าวผลการแข่งขัน (ภาพในสนาม) ก่อนข่าวประชุม/ประกาศ · ภาพแนวนอนเท่านั้น
  const isMatch = (t: string) => /ชนะ|แชมป์|คว้า|ถล่ม|เฉือน|พ่าย|เสมอ/.test(t);
  const slides: HeroSlide[] = news
    .filter((a) => a.cover && a.cover.w > a.cover.h)
    .sort((a, b) => Number(isMatch(b.title)) - Number(isMatch(a.title)) || b.date.localeCompare(a.date))
    .slice(0, 4)
    .map((a) => ({ href: csNewsHref(a.id), image: a.cover!.src, eyebrow: a.tag === "National Team Women" ? NT_WOMEN : NT_MEN, title: a.title, date: faNewsDate(a.date) }));
  const squad = [...men.players].sort((a, b) => Number(!!b.photo) - Number(!!a.photo) || (+a.no! || 99) - (+b.no! || 99));
  const upcoming = CS_TEAMS.flatMap((t) => nextOf(t, today).map((f) => ({ f, team: t.short }))).sort((a, b) => (a.f.date ?? "9999").localeCompare(b.f.date ?? "9999")).slice(0, 5);
  const results = CS_TEAMS.flatMap((t) => resultsOf(t).map((f) => ({ f, team: t.short }))).sort((a, b) => (b.f.date ?? "").localeCompare(a.f.date ?? "")).slice(0, 5);
  const [lead, ...rest] = news;
  // ภาพการ์ด "ชุดใหญ่": ข่าวแชมป์คิงส์คัพล่าสุด (ภาพทีมในสนาม)
  const menCover = FA_ARTICLES.find((a) => a.id === "2EqgF")?.cover?.src ?? slides[0]?.image;

  return (
    <CsShell>
      {/* ===== ส่วนบน: สไลด์ข่าวเด่นเต็มจอแรก — ให้ภาพกับพาดหัวมีที่หายใจ ===== */}
      <HeroSlider slides={slides} />

      {/* ===== นัดถัดไป / ผลล่าสุด (ชุดใหญ่) ===== */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pt-14 sm:px-6 sm:pt-24 lg:grid-cols-2 lg:gap-8">
        {next && (
          <Reveal>
            <MatchCard f={next} kind="next" team="ชุดใหญ่" />
          </Reveal>
        )}
        {last && (
          <Reveal delay={80}>
            <MatchCard f={last} kind="last" team="ชุดใหญ่" />
          </Reveal>
        )}
      </section>

      <div className="mx-auto max-w-7xl space-y-28 px-4 pt-20 sm:space-y-40 sm:px-6 sm:pt-28">
        {/* ===== ตัวเลขเด่น ===== */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal className="h-full">
            <Link href={FACTS.fifaRank.href} className={`${fx.shine} group flex h-full flex-col justify-between rounded-[1.75rem] bg-[#D21F3C] p-7 shadow-[0_24px_60px_-30px_rgb(210_31_60/0.9)]`}>
              <p className="text-sm font-semibold text-white/80">อันดับโลก</p>
              <p className={`${h} mt-4 text-7xl font-semibold leading-none`}>
                <CountUp to={FACTS.fifaRank.v} />
              </p>
              <p className="mt-3 flex items-center justify-between text-xs text-white/80">
                {FACTS.fifaRank.note} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </p>
            </Link>
          </Reveal>
          <Reveal delay={70} className="h-full">
            <Link href={FACTS.kingsCup.href} className={`${fx.shine} group flex h-full flex-col justify-between rounded-[1.75rem] bg-linear-to-br from-[#CDBB7E] to-[#9B8740] p-7 text-[#050E1A]`}>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Trophy className="h-4 w-4" /> คิงส์คัพ
              </p>
              <p className={`${h} mt-4 text-7xl font-semibold leading-none`}>
                <CountUp to={FACTS.kingsCup.v} />
                <span className="text-2xl"> สมัย</span>
              </p>
              <p className="mt-3 flex items-center justify-between text-xs font-medium">
                {FACTS.kingsCup.note} <ArrowUpRight className="h-4 w-4" />
              </p>
            </Link>
          </Reveal>
          <Reveal delay={140} className="h-full">
            <div className="flex h-full flex-col justify-between rounded-[1.75rem] bg-white/[0.05] p-7 ring-1 ring-white/10">
              <p className="text-sm font-semibold text-white/70">ยุค {coach.name}</p>
              <div className="mt-4 space-y-3">
                <StatBar label="ชนะ" value={coach.w ?? 0} max={coach.p ?? 1} color="bg-emerald-500" />
                <StatBar label="เสมอ" value={coach.d ?? 0} max={coach.p ?? 1} color="bg-slate-400" />
                <StatBar label="แพ้" value={coach.l ?? 0} max={coach.p ?? 1} />
              </div>
              <p className="mt-3 text-xs text-white/55">
                {coach.p} นัด · ชนะ {coach.pct}%
              </p>
            </div>
          </Reveal>
          <Reveal delay={210} className="h-full">
            <div className="flex h-full flex-col justify-between rounded-[1.75rem] bg-white/[0.05] p-7 ring-1 ring-white/10">
              <p className="text-sm font-semibold text-white/70">ฟอร์ม 5 นัดล่าสุด · ชุดใหญ่</p>
              <div className="mt-6">
                <FormGuide results={formOf(men)} />
              </div>
              <p className="mt-6 text-xs text-white/55">
                ลงเล่น <CountUp to={men.fixtures.filter((f) => f.result).length} /> นัด ในปี 2569
              </p>
            </div>
          </Reveal>
        </section>

        {/* ===== นักเตะชุดใหญ่ (เลื่อนแนวนอน) ===== */}
        <section>
          <Reveal>
            <CsTitle
              eyebrow={`Squad · ${men.squadNote?.split(" · ")[0] ?? "ชุดล่าสุด"}`}
              title={NT_PLAYERS}
              action={
                <Link href="/thailand-national-football-team/men" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                  ดูทั้งทีม <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          </Reveal>
          <Reveal className="mt-12">
            <Carousel label="นักเตะทีมชาติไทยชุดใหญ่">
              {squad.map((p) => (
                <div key={p.name} className="w-52 flex-none snap-start sm:w-60">
                  <PlayerCard p={p} sizes="15rem" />
                </div>
              ))}
            </Carousel>
          </Reveal>
        </section>

        {/* ===== ทีมชาติทุกชุด: เลือกชาย/หญิงก่อน แล้วค่อยเลือกชุด ===== */}
        <section>
          <Reveal>
            <CsTitle eyebrow="All Teams" title="ทีมชาติไทยทุกชุด" />
          </Reveal>
          <Reveal className="mt-12">
            <TeamPicker
              teams={CS_TEAMS.map((t) => ({ slug: t.slug, short: t.short, group: t.group, coach: headCoach(t)?.name ?? null, players: t.players.length }))}
              images={{ men: menCover ?? null, women: FA_ARTICLES.find((a) => a.id === "Sw-ZQ")?.cover?.src ?? null }}
            />
          </Reveal>
        </section>

        {/* ===== ข่าวฟุตบอลทีมชาติไทย: ข่าวหลักภาพใหญ่ + รายการด้านข้าง ===== */}
        {lead && (
          <section>
            <Reveal>
              <CsTitle
                eyebrow="Thailand National Team News"
                title={NT_NEWS}
                action={
                  <Link href="/thailand-national-football-team/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                    ข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </Reveal>
            <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-14">
              <Reveal className="lg:col-span-7">
                <Link href={csNewsHref(lead.id)} className="group block">
                  <span className="relative block aspect-16/10 overflow-hidden rounded-[1.75rem] bg-white/10">
                    {lead.cover && <Image src={lead.cover.src} alt="" fill sizes="(min-width: 1024px) 46rem, 100vw" className={`object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />}
                  </span>
                  <span className="mt-6 block text-sm text-[#CDBB7E]">{faNewsDate(lead.date)}</span>
                  <span className={`${h} mt-3 line-clamp-3 text-xl font-semibold leading-relaxed sm:text-2xl`}>{lead.title}</span>
                  <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
                    อ่านต่อ <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1.5`} />
                  </span>
                </Link>
              </Reveal>
              <ul className="divide-y divide-white/10 lg:col-span-5">
                {rest.slice(0, 4).map((a, i) => (
                  <li key={a.id} className="py-6 first:pt-0 last:pb-0">
                    <Reveal delay={i * 60}>
                      <Link href={csNewsHref(a.id)} className="group flex gap-5">
                        <span className="relative h-20 w-24 flex-none overflow-hidden rounded-2xl bg-white/10 sm:h-24 sm:w-32">
                          {a.thumb && <Image src={a.thumb} alt="" fill sizes="128px" className={`object-cover transition-transform duration-500 ${fx.ease} group-hover:scale-110`} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs text-[#CDBB7E]">{faNewsDate(a.date)}</span>
                          <span className="mt-2 line-clamp-3 text-[15px] font-medium leading-relaxed group-hover:text-[#CDBB7E]">{a.title}</span>
                        </span>
                      </Link>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ===== โปรแกรม · ผล (แท็บ) ===== */}
        <section>
          <Reveal>
            <CsTitle eyebrow="Fixtures · Results" title="โปรแกรมและผลการแข่งขัน" />
          </Reveal>
          <Reveal className="mt-12">
            <Tabs
              label="โปรแกรมและผลการแข่งขัน"
              tabs={[
                {
                  key: "fixtures",
                  label: "โปรแกรม",
                  content: upcoming.length ? (
                    <ul className="space-y-3">
                      {upcoming.map(({ f, team }, i) => (
                        <FixtureRow key={i} f={f} team={team} />
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-white/55">ยังไม่มีโปรแกรมที่ประกาศ</p>
                  ),
                },
                {
                  key: "results",
                  label: "ผลการแข่งขัน",
                  content: (
                    <ul className="space-y-3">
                      {results.map(({ f, team }, i) => (
                        <FixtureRow key={i} f={f} team={team} />
                      ))}
                    </ul>
                  ),
                },
              ]}
            />
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/thailand-national-football-team/matches" className="inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                โปรแกรม-ผลทั้งหมด <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </section>

        {/* ===== ทำเนียบโค้ช ===== */}
        <section>
          <Reveal>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#CDBB7E]">
                  <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                  Head Coaches since 1956
                </p>
                <h2 className={`${h} mt-2 text-3xl font-semibold uppercase sm:text-5xl`}>ทำเนียบหัวหน้าผู้ฝึกสอน</h2>
                <p className="mt-4 max-w-xl leading-relaxed text-white/70">
                  {CS_COACHES.length} ยุค ตั้งแต่ {CS_COACHES[0].name} ({CS_COACHES[0].period}) ถึง {coach.name} — พร้อมสถิติและผลงานของแต่ละยุค
                </p>
              </div>
              <Link href="/thailand-national-football-team/coaches" className="inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-[#D21F3C] px-6 text-sm font-semibold transition-colors hover:bg-[#B5172F] lg:self-end">
                <Trophy className="h-4 w-4" /> ดูทำเนียบทั้งหมด
              </Link>
            </div>
            <div className="mt-12">
              <Carousel label="หัวหน้าผู้ฝึกสอนทีมชาติไทย" fade={false}>
                {[...CS_COACHES]
                  .reverse()
                  .filter((c) => c.photo)
                  .map((c) => (
                    <Link key={c.name + c.period} href="/thailand-national-football-team/coaches" className="group w-44 flex-none snap-start sm:w-52">
                      <span className="relative block aspect-4/5 overflow-hidden rounded-2xl bg-white/10">
                        <Image src={c.photo!.src} alt={c.name} fill sizes="208px" className={`object-cover object-top transition-transform duration-500 ${fx.ease} group-hover:scale-105`} />
                      </span>
                      <span className="mt-3 block truncate text-sm font-semibold">{c.name}</span>
                      <span className="mt-1 block truncate text-xs text-white/50">{c.period}</span>
                    </Link>
                  ))}
              </Carousel>
            </div>
          </Reveal>
        </section>
      </div>

      <p className="mx-auto mt-24 max-w-7xl px-4 text-xs leading-relaxed text-white/45 sm:px-6">
        ข้อมูล ณ {CS_UPDATED} · รายชื่อฟุตบอลชาย ทีมชาติไทยจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ · ข้อมูลทีมอื่นและทำเนียบโค้ชอ้างอิง Wikipedia · ภาพบุคคลบางส่วนจาก Wikimedia Commons
      </p>
    </CsShell>
  );
}
