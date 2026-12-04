import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Trophy } from "lucide-react";
import { Rv } from "@/components/fa-home/FaMotion";
import { Reveal } from "@/components/g15/Reveal";
import { Carousel, CountUp, FormGuide, HeroSlider, StatBar, Tabs, type HeroSlide } from "@/components/changsuek/CsMotion";
import { Marquee, PitchLines, TeamArt } from "@/components/changsuek/CsArt";
import { Lineup, Tilt } from "@/components/changsuek/CsFx";
import { CsShell, CsTitle, FixtureRow, MatchCard, csNewsHref, formOf, h, lineupOf, nextOf, resultsOf } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { CS_CLUB_STATS, CS_COACHES, CS_LEVELS, CS_PLAYER_STATS, CS_SUMMARY, CS_TEAMS, CS_UPDATED } from "@/lib/changsuek";
import { CS_CATS, csCat, csTeamPhoto } from "@/lib/changsuek-media";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { faMeta, faNewsDate } from "@/lib/fa-home";

export const metadata = faMeta({
  title: "ช้างศึก ทีมชาติไทยทุกชุด",
  description: "ช้างศึก — ทีมชาติไทยทุกชุด ชาย หญิง เยาวชน ฟุตซอล ฟุตบอลชายหาด: รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน ข่าว และทำเนียบหัวหน้าผู้ฝึกสอนตั้งแต่ พ.ศ. 2499",
  path: "/chang-suek",
  image: "/changsuek/crest.webp",
});

// คำนวณ "นัดถัดไป" ใหม่ทุกชั่วโมง
export const revalidate = 3600;

// ตัวเลขเด่นจากข่าวทางการของสมาคมฯ (อัปเดตตามข่าวล่าสุด)
const FACTS = {
  fifaRank: { v: 90, note: "ฟีฟ่า แรงกิ้ง พ.ย. 2569", href: csNewsHref("-tiZK") },
  kingsCup: { v: 17, note: "แชมป์คิงส์คัพ (ล่าสุด ครั้งที่ 52)", href: csNewsHref("2EqgF") },
};

// ช้างศึก — ศูนย์รวมทีมชาติไทยทุกชุด แบบเว็บสโมสรฟุตบอล (พื้นมืด ภาพใหญ่ เว้นช่องว่างโปร่ง เลขเสื้อตัวโต) พร้อมโมชัน
// ข้อมูล: src/lib/changsuek.ts (ไฟล์รายชื่อของสมาคมฯ + Wikipedia) · ข่าว: src/lib/fa-articles.ts (หมวดทีมชาติ)
export default function ChangsuekPage() {
  const today = new Date().toISOString().slice(0, 10);
  const men = CS_TEAMS.find((t) => t.key === "men")!;
  const next = nextOf(men, today)[0];
  const last = resultsOf(men)[0];
  const coach = CS_COACHES[CS_COACHES.length - 1];
  const news = FA_ARTICLES.filter((a) => a.tag);
  // สไลด์: เลือกข่าวผลการแข่งขัน (ภาพในสนาม) ก่อนข่าวประชุม/ประกาศ · ภาพแนวนอนเท่านั้น
  const isMatch = (t: string) => /ชนะ|แชมป์|คว้า|ถล่ม|เฉือน|พ่าย|เสมอ/.test(t);
  const slides: HeroSlide[] = news
    .filter((a) => a.cover && a.cover.w > a.cover.h)
    .sort((a, b) => Number(isMatch(b.title)) - Number(isMatch(a.title)) || b.date.localeCompare(a.date))
    .slice(0, 4)
    .map((a) => ({ href: csNewsHref(a.id), image: a.cover!.src, eyebrow: a.tag === "National Team Women" ? "ทีมชาติหญิง" : "ทีมชาติไทย", title: a.title, date: faNewsDate(a.date) }));
  const lineup = lineupOf(men);
  const upcoming = CS_TEAMS.flatMap((t) => nextOf(t, today).map((f) => ({ f, team: t.short }))).sort((a, b) => (a.f.date ?? "9999").localeCompare(b.f.date ?? "9999")).slice(0, 5);
  const results = CS_TEAMS.flatMap((t) => resultsOf(t).map((f) => ({ f, team: t.short }))).sort((a, b) => (b.f.date ?? "").localeCompare(a.f.date ?? "")).slice(0, 5);
  const [lead, ...rest] = news;
  // ประตูสู่หน้าเลือกทีม: ประเภทละหนึ่งแผ่น (มีภาพเฉพาะประเภทที่มีภาพทีมจริง)
  const gates = CS_CATS.map((c) => {
    const list = CS_TEAMS.filter((t) => csCat(t) === c.key);
    return { ...c, count: list.length, photo: list.map(csTeamPhoto).find(Boolean) ?? null };
  });

  return (
    <CsShell>
      {/* ===== ส่วนบน: สไลด์ข่าวเด่นเต็มจอแรก — ให้ภาพกับพาดหัวมีที่หายใจ ===== */}
      <HeroSlider slides={slides} />

      <Marquee className="relative z-10 -mx-2 -mt-3 -rotate-1" words={["CHANGSUEK", "WAR ELEPHANTS", "THAILAND NATIONAL TEAMS", "SINCE 1916"]} />

      {/* ===== นัดถัดไป / ผลล่าสุด (ชุดใหญ่) ===== */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pt-16 sm:px-6 sm:pt-28 lg:grid-cols-2 lg:gap-8">
        {next && (
          <Rv v="left">
            <MatchCard f={next} kind="next" team="ชุดใหญ่" />
          </Rv>
        )}
        {last && (
          <Rv v="right" delay={100}>
            <MatchCard f={last} kind="last" team="ชุดใหญ่" />
          </Rv>
        )}
      </section>

      <div className="mx-auto max-w-7xl space-y-28 px-4 pt-20 sm:space-y-40 sm:px-6 sm:pt-28">
        {/* ===== ตัวเลขเด่น ===== */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Rv v="scale" className="h-full">
            <Tilt>
            <Link href={FACTS.fifaRank.href} className={`${fx.shine} group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] bg-[#D21F3C] p-7 shadow-[0_24px_60px_-30px_rgb(210_31_60/0.9)]`}>
              <PitchLines className="absolute inset-0 -z-10 h-full w-full text-white/20" />
              <p className="text-sm font-semibold text-white/80">อันดับโลก</p>
              <p className={`${h} mt-4 text-7xl font-semibold leading-none`}>
                <CountUp to={FACTS.fifaRank.v} />
              </p>
              <p className="mt-3 flex items-center justify-between text-xs text-white/80">
                {FACTS.fifaRank.note} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </p>
            </Link>
            </Tilt>
          </Rv>
          <Rv v="scale" delay={90} className="h-full">
            <Tilt>
            <Link href={FACTS.kingsCup.href} className={`${fx.shine} group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] bg-linear-to-br from-[#E6D59A] to-[#9B8740] p-7 text-[#050E1A]`}>
              <Trophy aria-hidden className="absolute -right-6 -top-4 -z-10 h-40 w-40 rotate-12 text-white/30" strokeWidth={1} />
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
            </Tilt>
          </Rv>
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

        {/* ===== นักเตะชุดใหญ่: แถวตัวใหญ่ ===== */}
        <section>
          <Reveal>
            <CsTitle
              eyebrow={`Squad · ${men.squadNote?.split(" · ")[0] ?? "ชุดล่าสุด"}`}
              title="นักเตะช้างศึก"
              action={
                <Link href="/chang-suek/men#squad" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                  ดูทั้งทีม <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          </Reveal>
          {lineup.length >= 5 && (
            <div className="mt-10">
              <Lineup players={lineup} href="/chang-suek/men#squad" />
            </div>
          )}
        </section>

        {/* ===== ประตูสู่ทีมชาติทุกชุด ===== */}
        <section>
          <Reveal>
            <CsTitle
              eyebrow="All Teams"
              title="เลือกทีมชาติ"
              action={
                <Link href="/chang-suek/teams" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#D21F3C] px-6 text-sm font-semibold transition-colors hover:bg-[#B5172F]">
                  ดูทุกทีม <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          </Reveal>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:flex lg:h-[32rem]">
            {gates.map((g, i) => (
              <li key={g.key} className={`min-w-0 transition-[flex-grow] duration-700 ${fx.ease} lg:flex-1 lg:basis-0 lg:focus-within:grow-[2.2] lg:hover:grow-[2.2]`}>
                <Rv delay={i * 110} className="h-full">
                  <Link href={`/chang-suek/teams#${g.key}`} className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-[#0A1829] ring-1 ring-white/10 transition-[box-shadow] duration-500 hover:shadow-[0_40px_70px_-34px_rgb(210_31_60/0.85)] hover:ring-[#D21F3C]/70">
                    <div className="relative aspect-16/10 overflow-hidden lg:aspect-auto lg:flex-1">
                      {g.photo ? <Image src={g.photo} alt={`ภาพ${g.label}`} fill sizes="(min-width: 1024px) 40rem, (min-width: 640px) 50vw, 100vw" className={`object-cover transition-transform duration-1000 ${fx.ease} group-hover:scale-105`} /> : <TeamArt cat={g.key} badge={g.en} />}
                    </div>
                    <div className="flex items-end justify-between gap-3 p-6">
                      <span className="min-w-0">
                        <span className={`${h} block truncate text-xl font-semibold leading-relaxed`}>{g.label}</span>
                        <span className="block text-sm text-white/55">{g.count} ชุด</span>
                      </span>
                      <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/10 transition-[background-color,transform] duration-300 ${fx.ease} group-hover:-rotate-45 group-hover:bg-[#D21F3C]`}>
                        <ArrowRight className="h-5 w-5" />
                      </span>
                    </div>
                  </Link>
                </Rv>
              </li>
            ))}
          </ul>
        </section>

        {/* ===== ข่าวช้างศึก: ข่าวหลักภาพใหญ่ + รายการด้านข้าง ===== */}
        {lead && (
          <section>
            <Reveal>
              <CsTitle
                eyebrow="Changsuek News"
                title="ข่าวช้างศึก"
                action={
                  <Link href="/chang-suek/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                    ข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </Reveal>
            <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-14">
              <Rv v="left" className="lg:col-span-7">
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
              </Rv>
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

        {/* ===== โปรแกรม · ผล · สถิติ (แท็บ) ===== */}
        <section>
          <Reveal>
            <CsTitle eyebrow="Fixtures · Results · Stats" title="โปรแกรมและผลการแข่งขัน" />
          </Reveal>
          <Reveal className="mt-12">
            <Tabs
              label="โปรแกรม ผล และสถิติ"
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
                {
                  key: "stats",
                  label: "สถิติการเรียกตัว",
                  content: (
                    <div className="space-y-6">
                      <p className="text-sm text-white/60">ทีมชาติชาย ชุดใหญ่ถึง U15 ปี 2025–2026 นับรวมชุดเก็บตัวและชุดแข่งขันจริง (1 ครั้งต่อ 1 รายชื่อในแต่ละประกาศ)</p>
                      {/* มือถือ: การ์ดรายระดับ (ไม่ต้องเลื่อนตารางแนวนอน) */}
                      <ul className="space-y-2.5 sm:hidden">
                        {CS_SUMMARY.map((r) => {
                          const t = CS_TEAMS.find((x) => x.short === r.level || (r.level === "ชุดใหญ่" && x.key === "men"));
                          return (
                            <li key={r.level} className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.07]">
                              <p className={`${h} text-lg font-semibold`}>{t ? <Link href={`/chang-suek/${t.slug}`} className="hover:text-[#CDBB7E]">{r.level}</Link> : r.level}</p>
                              <dl className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1.5 text-sm">
                                {(
                                  [
                                    ["ประกาศ", r.callups],
                                    ["รายชื่อ (ครั้ง)", r.entries],
                                    ["นักเตะ (คน)", r.players],
                                    ["สโมสร", r.clubs],
                                    ["สโมสรไทย", r.thai],
                                    ["โรงเรียน", r.school],
                                    ["ต่างประเทศ", r.abroad],
                                  ] as const
                                ).map(([k, v]) => (
                                  <div key={k} className="flex justify-between gap-2">
                                    <dt className="text-white/55">{k}</dt>
                                    <dd className="tabular-nums text-white/90">{v}</dd>
                                  </div>
                                ))}
                              </dl>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-white/10 sm:block">
                        <table className="w-full min-w-[42rem] text-sm">
                          <thead className="bg-white/[0.06] text-left text-xs text-white/60">
                            <tr>
                              {["ระดับ", "ประกาศ", "รายชื่อ (ครั้ง)", "นักเตะ (คน)", "สโมสร", "สโมสรไทย", "โรงเรียน", "ต่างประเทศ"].map((x) => (
                                <th key={x} className="px-4 py-3 font-medium first:pl-5">
                                  {x}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {CS_SUMMARY.map((r) => {
                              const t = CS_TEAMS.find((x) => x.short === r.level || (r.level === "ชุดใหญ่" && x.key === "men"));
                              return (
                                <tr key={r.level} className="border-t border-white/[0.07] transition-colors hover:bg-white/[0.04]">
                                  <td className={`${h} px-4 py-3 pl-5 font-semibold`}>{t ? <Link href={`/chang-suek/${t.slug}`} className="hover:text-[#CDBB7E]">{r.level}</Link> : r.level}</td>
                                  {[r.callups, r.entries, r.players, r.clubs, r.thai, r.school, r.abroad].map((v, k) => (
                                    <td key={k} className="px-4 py-3 tabular-nums text-white/80">
                                      {v}
                                    </td>
                                  ))}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className="grid gap-5 lg:grid-cols-2">
                        {[
                          { t: "นักเตะที่ถูกเรียกตัวมากที่สุด", rows: CS_PLAYER_STATS.slice(0, 5).map((p) => ({ k: p.name, sub: `${p.pos} · ${p.club} · ${CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => `${l} ${p.byLevel[l]}`).join(" / ")}`, v: p.total })) },
                          { t: "สโมสร/ต้นสังกัดที่ส่งนักเตะมากที่สุด", rows: CS_CLUB_STATS.slice(0, 5).map((c) => ({ k: c.club, sub: `${c.type} · ${c.players} คน · มากสุด ${c.top}`, v: c.total })) },
                        ].map((box) => (
                          <div key={box.t} className="rounded-2xl bg-white/[0.04] p-6 ring-1 ring-white/[0.07]">
                            <p className={`${h} font-semibold uppercase`}>{box.t}</p>
                            <ol className="mt-5 space-y-4">
                              {box.rows.map((r, i) => (
                                <li key={r.k} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3">
                                  <span className={`${h} text-lg font-semibold ${i < 3 ? "text-[#D21F3C]" : "text-white/40"}`}>{i + 1}</span>
                                  <span className="min-w-0">
                                    <span className="block truncate font-semibold">{r.k}</span>
                                    <span className="block text-xs leading-snug text-white/50 sm:truncate">{r.sub}</span>
                                  </span>
                                  <span className={`${h} text-xl font-semibold`}>{r.v}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        ))}
                      </div>
                    </div>
                  ),
                },
              ]}
            />
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/chang-suek/matches" className="inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                โปรแกรม-ผลทั้งหมด <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/chang-suek/stats" className="inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                สถิติทั้งหมด <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </section>

        <Marquee tone="line" reverse className="-mx-4 sm:-mx-6" words={["HEAD COACHES", "SINCE 1956", "CHANGSUEK"]} />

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
              <Link href="/chang-suek/coaches" className="inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-[#D21F3C] px-6 text-sm font-semibold transition-colors hover:bg-[#B5172F] lg:self-end">
                <Trophy className="h-4 w-4" /> ดูทำเนียบทั้งหมด
              </Link>
            </div>
            <div className="mt-12">
              <Carousel label="หัวหน้าผู้ฝึกสอนทีมชาติไทย" fade={false}>
                {[...CS_COACHES]
                  .reverse()
                  .filter((c) => c.photo)
                  .map((c) => (
                    <Link key={c.name + c.period} href="/chang-suek/coaches" className="group w-44 flex-none snap-start sm:w-52">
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
        ข้อมูล ณ {CS_UPDATED} · รายชื่อทีมชาติชายจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ · ข้อมูลทีมอื่นและทำเนียบโค้ชอ้างอิง Wikipedia · ภาพบุคคลบางส่วนจาก Wikimedia Commons —{" "}
        <Link href="/chang-suek/credits" className="font-semibold text-white/80 hover:text-white hover:underline">
          เครดิตภาพและแหล่งข้อมูล
        </Link>
      </p>
    </CsShell>
  );
}
