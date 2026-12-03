import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Trophy } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { Carousel, CountUp, FormGuide, HeroSlider, StatBar, Tabs, type HeroSlide } from "@/components/changsuek/CsMotion";
import { CREST, CsShell, CsTitle, FixtureRow, MatchCard, PlayerCard, TeamTabs, formOf, h, headCoach, nextOf, resultsOf } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { CS_CLUB_STATS, CS_COACHES, CS_LEVELS, CS_PLAYER_STATS, CS_SUMMARY, CS_TEAMS, CS_UPDATED } from "@/lib/changsuek";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";
import { SPONSORS, faMeta, faNewsDate } from "@/lib/fa-home";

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
  fifaRank: { v: 90, note: "ฟีฟ่า แรงกิ้ง พ.ย. 2569", href: faArticleHref("-tiZK") },
  kingsCup: { v: 17, note: "แชมป์คิงส์คัพ (ล่าสุด ครั้งที่ 52)", href: faArticleHref("2EqgF") },
};

// ช้างศึก — ศูนย์รวมทีมชาติไทยทุกชุด แบบเว็บสโมสรฟุตบอล (พื้นมืด ภาพใหญ่ ตัวหนาเอียง เลขเสื้อตัวโต) พร้อมโมชัน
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
    .map((a) => ({ href: faArticleHref(a.id), image: a.cover!.src, eyebrow: a.tag === "National Team Women" ? "ทีมชาติหญิง" : "ทีมชาติไทย", title: a.title, date: faNewsDate(a.date) }));
  const squad = [...men.players].sort((a, b) => Number(!!b.photo) - Number(!!a.photo) || (+a.no! || 99) - (+b.no! || 99));
  const upcoming = CS_TEAMS.flatMap((t) => nextOf(t, today).map((f) => ({ f, team: t.short }))).sort((a, b) => (a.f.date ?? "9999").localeCompare(b.f.date ?? "9999")).slice(0, 8);
  const results = CS_TEAMS.flatMap((t) => resultsOf(t).map((f) => ({ f, team: t.short }))).sort((a, b) => (b.f.date ?? "").localeCompare(a.f.date ?? "")).slice(0, 10);
  const [lead, ...rest] = news;
  // ภาพการ์ด "ชุดใหญ่": ข่าวแชมป์คิงส์คัพล่าสุด (ภาพทีมในสนาม)
  const menCover = FA_ARTICLES.find((a) => a.id === "2EqgF")?.cover?.src ?? slides[0]?.image;
  const others = CS_TEAMS.filter((t) => t.key !== "men");

  return (
    <CsShell>
      {/* ===== ส่วนบน: สไลด์ข่าวเด่นช้างศึก + ตราลอย + ชื่อโปร่งตัวโต ===== */}
      <section className="relative">
        <span aria-hidden className={`${h} ${fx.slideInRight} pointer-events-none absolute -right-6 top-24 z-10 hidden select-none text-[11rem] font-extrabold uppercase italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.12)] xl:block`}>
          Changsuek
        </span>
        <Image src={CREST} alt="" aria-hidden width={487} height={640} priority className={`${fx.float} pointer-events-none absolute right-10 top-36 z-10 hidden w-56 drop-shadow-[0_30px_60px_rgb(0_0_0/0.6)] lg:block xl:right-24 xl:w-64`} />
        <div className="absolute inset-x-0 top-0 z-20 mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/70">
            <span aria-hidden className="flex h-1 w-10 overflow-hidden rounded-full">
              <span className="flex-1 bg-[#D21F3C]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#2B5BA8]" />
            </span>
            ช้างศึก · Thailand National Teams
          </p>
        </div>
        <HeroSlider slides={slides} />
      </section>

      {/* ===== นัดถัดไป / ผลล่าสุด (ชุดใหญ่) — ทับขอบล่างของส่วนบน ===== */}
      <section className="relative z-20 mx-auto -mt-10 grid max-w-7xl gap-4 px-4 sm:px-6 lg:grid-cols-2">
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

      <div className="mx-auto max-w-7xl space-y-24 px-4 pt-14 sm:space-y-32 sm:px-6">
        <TeamTabs teams={CS_TEAMS} />

        {/* ===== ตัวเลขเด่น ===== */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal className="h-full">
            <Link href={FACTS.fifaRank.href} className={`${fx.shine} group flex h-full flex-col justify-between rounded-[1.75rem] bg-[#D21F3C] p-6 shadow-[0_24px_60px_-30px_rgb(210_31_60/0.9)]`}>
              <p className="text-sm font-semibold text-white/80">อันดับโลก</p>
              <p className={`${h} mt-4 text-7xl font-extrabold italic leading-none`}>
                <CountUp to={FACTS.fifaRank.v} />
              </p>
              <p className="mt-3 flex items-center justify-between text-xs text-white/80">
                {FACTS.fifaRank.note} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </p>
            </Link>
          </Reveal>
          <Reveal delay={70} className="h-full">
            <Link href={FACTS.kingsCup.href} className={`${fx.shine} group flex h-full flex-col justify-between rounded-[1.75rem] bg-linear-to-br from-[#CDBB7E] to-[#9B8740] p-6 text-[#050E1A]`}>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Trophy className="h-4 w-4" /> คิงส์คัพ
              </p>
              <p className={`${h} mt-4 text-7xl font-extrabold italic leading-none`}>
                <CountUp to={FACTS.kingsCup.v} />
                <span className="text-2xl"> สมัย</span>
              </p>
              <p className="mt-3 flex items-center justify-between text-xs font-medium">
                {FACTS.kingsCup.note} <ArrowUpRight className="h-4 w-4" />
              </p>
            </Link>
          </Reveal>
          <Reveal delay={140} className="h-full">
            <div className="flex h-full flex-col justify-between rounded-[1.75rem] bg-white/[0.05] p-6 ring-1 ring-white/10">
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
            <div className="flex h-full flex-col justify-between rounded-[1.75rem] bg-white/[0.05] p-6 ring-1 ring-white/10">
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
              title="นักเตะช้างศึก"
              ghost="Squad"
              action={
                <Link href="/chang-suek/men" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                  ดูทั้งทีม <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          </Reveal>
          <Reveal className="mt-10">
            <Carousel label="นักเตะทีมชาติไทยชุดใหญ่">
              {squad.map((p) => (
                <div key={p.name} className="w-52 flex-none snap-start sm:w-60">
                  <PlayerCard p={p} sizes="15rem" />
                </div>
              ))}
            </Carousel>
          </Reveal>
        </section>

        {/* ===== ทีมชาติทุกชุด (bento) ===== */}
        <section>
          <Reveal>
            <CsTitle eyebrow="All Teams" title="ทีมชาติไทยทุกชุด" ghost="Teams" />
          </Reveal>
          <div className="mt-10 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Reveal className="col-span-2 row-span-2">
              <Link href="/chang-suek/men" className={`${fx.shine} group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-[1.75rem] p-6 sm:p-8`}>
                {menCover && <Image src={menCover} alt="" fill sizes="(min-width: 1024px) 40rem, 100vw" className={`-z-20 object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />}
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-[#050E1A]/60 to-[#050E1A]/10" />
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#CDBB7E]">ฟุตบอลชาย</p>
                <p className={`${h} mt-1 text-4xl font-extrabold uppercase italic leading-none sm:text-6xl`}>ชุดใหญ่</p>
                <p className="mt-2 text-sm text-white/75">หัวหน้าผู้ฝึกสอน {headCoach(men)?.name} · {men.players.length} นักเตะ</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
                  เข้าสู่หน้าทีม <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1.5`} />
                </span>
              </Link>
            </Reveal>
            {others.map((t, i) => {
              const c = headCoach(t);
              const accent = /หญิง/.test(t.group) ? "from-[#3A1730] to-[#0A1829]" : /ฟุตซอล|ชายหาด/.test(t.group) ? "from-[#13324A] to-[#0A1829]" : "from-[#12294A] to-[#0A1829]";
              return (
                <Reveal key={t.slug} delay={(i % 4) * 50} className="h-full">
                  <Link href={`/chang-suek/${t.slug}`} className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[1.5rem] bg-linear-to-br ${accent} p-5 ring-1 ring-white/10 transition-[box-shadow] duration-300 hover:ring-[#D21F3C]/60`}>
                    <span aria-hidden className={`${h} pointer-events-none absolute -bottom-4 -right-2 select-none text-7xl font-extrabold uppercase italic leading-none text-white/[0.06] transition-transform duration-500 ${fx.ease} group-hover:-translate-x-2`}>
                      {t.short.replace("ฟุตบอล", "")}
                    </span>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CDBB7E]">{t.group}</p>
                    <div>
                      <p className={`${h} text-2xl font-bold uppercase italic leading-tight`}>{t.short}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-white/55">{c ? c.name : `${t.players.length} นักเตะ`}</p>
                    </div>
                    <ArrowUpRight className={`absolute right-4 top-4 h-5 w-5 text-white/40 transition-[transform,color] duration-300 ${fx.ease} group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white`} />
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ===== ข่าวช้างศึก: ข่าวหลักภาพใหญ่ + รายการด้านข้าง ===== */}
        {lead && (
          <section>
            <Reveal>
              <CsTitle
                eyebrow="Changsuek News"
                title="ข่าวช้างศึก"
                ghost="News"
                action={
                  <Link href="/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                    ข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </Reveal>
            <div className="mt-10 grid gap-4 lg:grid-cols-12">
              <Reveal className="lg:col-span-8">
                <Link href={faArticleHref(lead.id)} className="group relative isolate flex min-h-96 flex-col justify-end overflow-hidden rounded-[1.75rem] p-6 sm:min-h-[30rem] sm:p-9">
                  {lead.cover && <Image src={lead.cover.src} alt="" fill sizes="(min-width: 1024px) 52rem, 100vw" className={`-z-20 object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />}
                  <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-[#050E1A]/50 to-transparent" />
                  <p className="text-xs font-semibold text-[#CDBB7E]">{faNewsDate(lead.date)}</p>
                  <p className={`${h} mt-2 max-w-2xl text-2xl font-bold italic leading-snug sm:text-4xl`}>{lead.title}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
                    อ่านต่อ <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1.5`} />
                  </span>
                </Link>
              </Reveal>
              <ul className="grid gap-3 lg:col-span-4">
                {rest.slice(0, 4).map((a, i) => (
                  <li key={a.id}>
                    <Reveal delay={i * 60}>
                      <Link href={faArticleHref(a.id)} className={`group flex gap-4 rounded-2xl p-3 transition-colors duration-200 ${i === 0 ? "bg-[#D21F3C] hover:bg-[#B5172F]" : "bg-white/[0.04] ring-1 ring-white/[0.07] hover:bg-white/[0.08]"}`}>
                        <span className="relative h-20 w-24 flex-none overflow-hidden rounded-xl bg-white/10">
                          {a.thumb && <Image src={a.thumb} alt="" fill sizes="96px" className={`object-cover transition-transform duration-500 ${fx.ease} group-hover:scale-110`} />}
                        </span>
                        <span className="min-w-0">
                          <span className={`block text-[11px] ${i === 0 ? "text-white/80" : "text-[#CDBB7E]"}`}>{faNewsDate(a.date)}</span>
                          <span className="mt-1 line-clamp-3 block text-sm font-semibold leading-snug">{a.title}</span>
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
            <CsTitle eyebrow="Fixtures · Results · Stats" title="โปรแกรมและผลการแข่งขัน" ghost="Fixtures" />
          </Reveal>
          <Reveal className="mt-10">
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
                      <div className="overflow-x-auto rounded-2xl ring-1 ring-white/10">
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
                                  <td className={`${h} px-4 py-3 pl-5 font-bold italic`}>{t ? <Link href={`/chang-suek/${t.slug}`} className="hover:text-[#CDBB7E]">{r.level}</Link> : r.level}</td>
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
                      <div className="grid gap-4 lg:grid-cols-2">
                        {[
                          { t: "นักเตะที่ถูกเรียกตัวมากที่สุด", rows: CS_PLAYER_STATS.slice(0, 8).map((p) => ({ k: p.name, sub: `${p.pos} · ${p.club} · ${CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => `${l} ${p.byLevel[l]}`).join(" / ")}`, v: p.total })) },
                          { t: "สโมสร/ต้นสังกัดที่ส่งนักเตะมากที่สุด", rows: CS_CLUB_STATS.slice(0, 8).map((c) => ({ k: c.club, sub: `${c.type} · ${c.players} คน · มากสุด ${c.top}`, v: c.total })) },
                        ].map((box) => (
                          <div key={box.t} className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/[0.07]">
                            <p className={`${h} font-bold uppercase italic`}>{box.t}</p>
                            <ol className="mt-3 space-y-2.5">
                              {box.rows.map((r, i) => (
                                <li key={r.k} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3">
                                  <span className={`${h} text-lg font-bold italic ${i < 3 ? "text-[#D21F3C]" : "text-white/40"}`}>{i + 1}</span>
                                  <span className="min-w-0">
                                    <span className="block truncate font-semibold">{r.k}</span>
                                    <span className="block truncate text-xs text-white/50">{r.sub}</span>
                                  </span>
                                  <span className={`${h} text-xl font-bold`}>{r.v}</span>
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
          </Reveal>
        </section>

        {/* ===== ทำเนียบโค้ช ===== */}
        <section>
          <Reveal className="relative isolate overflow-hidden rounded-[2rem] bg-linear-to-br from-[#12294A] to-[#0A1829] p-7 ring-1 ring-white/10 sm:rounded-[2.5rem] sm:p-12">
            <span aria-hidden className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#D21F3C]/25 blur-3xl" />
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#CDBB7E]">
                  <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                  Head Coaches since 1956
                </p>
                <h2 className={`${h} mt-2 text-3xl font-bold uppercase italic sm:text-5xl`}>ทำเนียบหัวหน้าผู้ฝึกสอน</h2>
                <p className="mt-3 max-w-xl text-white/70">
                  {CS_COACHES.length} ยุค ตั้งแต่ {CS_COACHES[0].name} ({CS_COACHES[0].period}) ถึง {coach.name} — พร้อมสถิติและผลงานของแต่ละยุค
                </p>
              </div>
              <Link href="/chang-suek/coaches" className="inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-[#D21F3C] px-6 text-sm font-semibold transition-colors hover:bg-[#B5172F] lg:self-end">
                <Trophy className="h-4 w-4" /> ดูทำเนียบทั้งหมด
              </Link>
            </div>
            <div className="mt-8">
              <Carousel label="หัวหน้าผู้ฝึกสอนทีมชาติไทย" fade={false}>
                {[...CS_COACHES]
                  .reverse()
                  .filter((c) => c.photo)
                  .map((c) => (
                    <Link key={c.name + c.period} href="/chang-suek/coaches" className="group w-36 flex-none snap-start sm:w-40">
                      <span className="relative block aspect-4/5 overflow-hidden rounded-2xl bg-white/10">
                        <Image src={c.photo!.src} alt={c.name} fill sizes="160px" className={`object-cover object-top grayscale transition-[filter,transform] duration-500 ${fx.ease} group-hover:-translate-y-1 group-hover:grayscale-0`} />
                      </span>
                      <span className="mt-2 block truncate text-sm font-semibold">{c.name}</span>
                      <span className="block truncate text-xs text-white/50">{c.period}</span>
                    </Link>
                  ))}
              </Carousel>
            </div>
          </Reveal>
        </section>
      </div>

      {/* ===== ผู้สนับสนุน (แถบวิ่ง) ===== */}
      <section className={`${fx.marqueeWrap} mt-24 overflow-hidden bg-white py-8 sm:mt-32`} aria-label="ผู้สนับสนุนอย่างเป็นทางการ">
        <ul className={`${fx.marquee} flex w-max gap-4`}>
          {[...SPONSORS, ...SPONSORS].map((s, i) => (
            <li key={s.name + i} aria-hidden={i >= SPONSORS.length} className="relative aspect-16/7 w-48 flex-none overflow-hidden rounded-xl">
              <Image src={s.logo} alt={i < SPONSORS.length ? s.name : ""} fill sizes="12rem" className="object-cover" />
            </li>
          ))}
        </ul>
      </section>

      <p className="mx-auto max-w-7xl px-4 pt-10 text-xs leading-relaxed text-white/45 sm:px-6">
        ข้อมูล ณ {CS_UPDATED} · รายชื่อทีมชาติชายจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ · ข้อมูลทีมอื่นและทำเนียบโค้ชอ้างอิง Wikipedia · ภาพบุคคลบางส่วนจาก Wikimedia Commons —{" "}
        <Link href="/chang-suek/credits" className="font-semibold text-white/80 hover:text-white hover:underline">
          เครดิตภาพและแหล่งข้อมูล
        </Link>
      </p>
    </CsShell>
  );
}
