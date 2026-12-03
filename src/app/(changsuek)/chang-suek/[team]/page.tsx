import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { Carousel, CountUp, FormGuide, PositionFilter, Tabs } from "@/components/changsuek/CsMotion";
import { CREST, Crumbs, CsShell, CsTitle, FixtureRow, MatchCard, POS_LABEL, PlayerCard, StaffCard, TeamTabs, csNewsHref, formOf, h, headCoach, nextOf, resultsOf } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { CS_TEAMS, CS_UPDATED, csTeam } from "@/lib/changsuek";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { faMeta, faNewsDate } from "@/lib/fa-home";

export const revalidate = 3600;
export const dynamicParams = false;
export function generateStaticParams() {
  return CS_TEAMS.map((t) => ({ team: t.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ team: string }> }) {
  const t = csTeam((await params).team);
  if (!t) return { title: "ไม่พบทีม" };
  return faMeta({ title: `${t.name} — ช้างศึก`, description: `${t.name}: รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน${t.callups?.length ? " และประวัติการเรียกตัว" : ""}`, path: `/chang-suek/${t.slug}`, image: "/changsuek/crest.webp" });
}

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5";

// หน้าทีมชาติแต่ละชุด — แบบหน้าทีมของเว็บสโมสร: ชื่อทีมตัวโต + ตราลอย · นัดถัดไป/ผลล่าสุด · ตัวเลขนับขึ้น · นักเตะกรองตามตำแหน่ง · ทีมงาน · โปรแกรม/ผล (แท็บ) · ประวัติการเรียกตัว · ทำเนียบโค้ช · ข่าว
export default async function TeamPage({ params }: { params: Promise<{ team: string }> }) {
  const t = csTeam((await params).team);
  if (!t) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = nextOf(t, today);
  const results = resultsOf(t);
  const coach = headCoach(t);
  const women = /หญิง/.test(t.group);
  const futsalOrBeach = /ฟุตซอล|ชายหาด/.test(t.group);
  const news = futsalOrBeach ? [] : FA_ARTICLES.filter((a) => a.tag === (women ? "National Team Women" : "National Team Men")).slice(0, 3);
  const wdl = { W: results.filter((f) => f.result === "W").length, D: results.filter((f) => f.result === "D").length, L: results.filter((f) => f.result === "L").length };
  const form = formOf(t);
  const staff = t.staff.flatMap((r) => r.people.map((p) => ({ p, role: r.role })));
  const posGroups = [
    { key: "all", label: "ทั้งหมด", count: t.players.length },
    ...(["GK", "DF", "MF", "FW"] as const).map((k) => ({ key: k, label: POS_LABEL[k], count: t.players.filter((p) => p.pos === k).length })),
    ...(t.players.some((p) => !p.pos) ? [{ key: "none", label: "ไม่ระบุ", count: t.players.filter((p) => !p.pos).length }] : []),
  ].filter((g) => g.count > 0);
  // ชื่อทีมสองบรรทัด: "ทีมชาติไทย" + ป้ายใหญ่ (ชุดใหญ่ / U23 / ฟุตซอล / ชายหาด)
  const big = /U\d+/.exec(t.short)?.[0] ?? (/ฟุตซอล/.test(t.short) ? "ฟุตซอล" : /ชายหาด/.test(t.short) ? "ชายหาด" : "ชุดใหญ่");
  const line1 = /หญิง/.test(t.group + t.short) ? "ทีมชาติไทย · หญิง" : "ทีมชาติไทย";

  return (
    <CsShell>
      {/* ===== ส่วนบน: ชื่อทีมตัวโต + ตราลอย + นัดถัดไป/ผลล่าสุด ===== */}
      <section className="relative isolate overflow-hidden">
        <span aria-hidden className="absolute -left-40 top-10 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#D21F3C]/25 blur-3xl" />
        <span aria-hidden className="absolute -right-40 bottom-0 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#2B5BA8]/20 blur-3xl" />
        <span aria-hidden className={`${h} ${fx.slideInRight} pointer-events-none absolute -right-4 top-16 -z-10 select-none whitespace-nowrap text-[9rem] font-extrabold uppercase italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.08)] sm:text-[14rem]`}>
          {big}
        </span>
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-28 sm:px-6 sm:pb-20">
          <Crumbs items={[{ href: "/", label: "หน้าแรก" }, { href: "/chang-suek", label: "ช้างศึก" }, { label: t.short }]} />
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center">
            <div>
              <p className={`${fx.rise} flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#CDBB7E]`}>
                <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                ช้างศึก · {t.group}
              </p>
              <h1 className={`${h} mt-4 font-extrabold uppercase italic leading-[0.95] tracking-tight`}>
                <span className={`${fx.rise} block text-3xl text-white/85 sm:text-5xl`} style={{ animationDelay: "60ms" }}>
                  {line1}
                </span>
                <span className={`${fx.rise} block text-6xl text-[#D21F3C] sm:text-8xl lg:text-9xl`} style={{ animationDelay: "120ms" }}>
                  {big}
                </span>
              </h1>
              {t.squadNote && (
                <p className={`${fx.rise} mt-5 max-w-xl text-white/70`} style={{ animationDelay: "180ms" }}>
                  ชุดล่าสุด: {t.squadNote}
                </p>
              )}
              <div className={`${fx.rise} mt-7 flex flex-wrap items-center gap-3`} style={{ animationDelay: "240ms" }}>
                {coach && (
                  <span className="flex items-center gap-3 rounded-full bg-white/[0.07] py-1.5 pl-1.5 pr-5 ring-1 ring-white/10 backdrop-blur-md">
                    <span className="relative h-11 w-11 overflow-hidden rounded-full bg-[#12294A]">
                      {coach.photo ? <Image src={coach.photo.src} alt={coach.name} fill sizes="44px" className="object-cover object-top" /> : <Image src={CREST} alt="" width={30} height={40} className="absolute left-1/2 top-1/2 w-6 -translate-x-1/2 -translate-y-1/2 opacity-60" />}
                    </span>
                    <span>
                      <span className="block text-[11px] text-white/55">หัวหน้าผู้ฝึกสอน</span>
                      <span className="block text-sm font-semibold">{coach.name}</span>
                    </span>
                  </span>
                )}
                {form.length > 0 && (
                  <span className="flex items-center gap-3 rounded-full bg-white/[0.07] py-1.5 pl-4 pr-1.5 ring-1 ring-white/10">
                    <span className="text-[11px] text-white/55">ฟอร์ม</span>
                    <FormGuide results={form} />
                  </span>
                )}
              </div>
            </div>
            <div className="relative">
              <Image src={CREST} alt="ตราช้างศึก" width={487} height={640} priority className={`${fx.float} mx-auto w-40 drop-shadow-[0_30px_60px_rgb(0_0_0/0.6)] sm:w-52 ${upcoming[0] || results[0] ? "lg:hidden" : ""}`} />
              <div className="hidden space-y-4 lg:block">
                {upcoming[0] && <MatchCard f={upcoming[0]} kind="next" />}
                {results[0] && <MatchCard f={results[0]} kind="last" />}
              </div>
            </div>
          </div>

          {/* ตัวเลขนับขึ้น */}
          <dl className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: "นักเตะชุดล่าสุด", v: t.players.length, show: t.players.length > 0 },
              { k: "ครั้งที่เรียกตัว (2025–26)", v: t.callups?.length ?? 0, show: !!t.callups?.length },
              { k: "ชนะ", v: wdl.W, show: results.length > 0, c: "text-emerald-400" },
              { k: "เสมอ / แพ้", v: null, show: results.length > 0, d: `${wdl.D} / ${wdl.L}` },
              { k: "ทีมงาน", v: staff.length, show: staff.length > 0 && !(t.callups?.length) },
            ]
              .filter((s) => s.show)
              .slice(0, 4)
              .map((s, i) => (
                <Reveal key={s.k} delay={i * 60}>
                  <div className="flex flex-col-reverse rounded-[1.5rem] bg-white/[0.05] p-5 ring-1 ring-white/10">
                    <dt className="mt-1 text-xs text-white/55">{s.k}</dt>
                    <dd className={`${h} text-5xl font-extrabold italic leading-none ${s.c ?? ""}`}>{s.v != null ? <CountUp to={s.v} /> : s.d}</dd>
                  </div>
                </Reveal>
              ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-24 px-4 sm:space-y-28 sm:px-6">
        <TeamTabs teams={CS_TEAMS} active={t.slug} />

        {/* นัดถัดไป/ผลล่าสุด บนจอเล็ก */}
        {(upcoming[0] || results[0]) && (
          <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
            {upcoming[0] && <MatchCard f={upcoming[0]} kind="next" />}
            {results[0] && <MatchCard f={results[0]} kind="last" />}
          </div>
        )}

        {/* ===== นักเตะ ===== */}
        <section id="squad" className="scroll-mt-24">
          <Reveal>
            <CsTitle eyebrow={t.squadNote ? t.squadNote.split(" · ")[0] : "Squad"} title="รายชื่อนักเตะ" ghost="Squad" />
          </Reveal>
          <div className="mt-10">
            {t.players.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.04] p-6 text-sm text-white/60 ring-1 ring-white/[0.07]">ยังไม่มีรายชื่อนักเตะชุดล่าสุดของทีมนี้ในระบบ</p>
            ) : (
              <PositionFilter groups={posGroups} gridClass={GRID} items={t.players.map((p) => ({ key: p.name, pos: p.pos ?? "none", node: <PlayerCard p={p} /> }))} />
            )}
          </div>
        </section>

        {/* ===== ทีมงาน ===== */}
        {staff.length > 0 && (
          <section id="staff" className="scroll-mt-24">
            <Reveal>
              <CsTitle eyebrow="Staff" title="ทีมงานผู้ฝึกสอน" ghost="Staff" />
            </Reveal>
            <Reveal className="mt-10">
              {staff.length > 5 ? (
                <Carousel label="ทีมงานผู้ฝึกสอนและเจ้าหน้าที่">
                  {staff.map(({ p, role }) => (
                    <div key={role + p.name} className="w-44 flex-none snap-start sm:w-52">
                      <StaffCard p={p} role={role} />
                    </div>
                  ))}
                </Carousel>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                  {staff.map(({ p, role }) => (
                    <StaffCard key={role + p.name} p={p} role={role} />
                  ))}
                </div>
              )}
            </Reveal>
          </section>
        )}

        {/* ===== โปรแกรม / ผล ===== */}
        {t.fixtures.length > 0 && (
          <section id="fixtures" className="scroll-mt-24">
            <Reveal>
              <CsTitle eyebrow="Fixtures & Results" title="โปรแกรมและผลการแข่งขัน" ghost="Matches" />
            </Reveal>
            <Reveal className="mt-10">
              <Tabs
                label="โปรแกรมและผลการแข่งขัน"
                tabs={[
                  ...(upcoming.length ? [{ key: "next", label: `โปรแกรม (${upcoming.length})`, content: <ul className="space-y-3">{upcoming.map((f, i) => <FixtureRow key={i} f={f} />)}</ul> }] : []),
                  { key: "results", label: `ผลการแข่งขัน (${results.length})`, content: results.length ? <ul className="space-y-3">{results.map((f, i) => <FixtureRow key={i} f={f} />)}</ul> : <p className="text-sm text-white/55">ยังไม่มีผลการแข่งขัน</p> },
                ]}
              />
            </Reveal>
          </section>
        )}

        {/* ===== ประวัติการเรียกตัว ===== */}
        {t.callups && t.callups.length > 0 && (
          <section id="callups" className="scroll-mt-24">
            <Reveal>
              <CsTitle eyebrow="Call-ups 2025–2026" title={`ประวัติการเรียกตัว ${t.short}`} ghost="Call-ups" />
            </Reveal>
            <ol className="mt-10 space-y-3">
              {[...t.callups].reverse().map((c, i) => (
                <li key={c.title + c.period}>
                  <Reveal delay={Math.min(i, 6) * 40}>
                    <details open={i === 0} className="group/d overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08] open:bg-white/[0.06]">
                      <summary className="flex cursor-pointer list-none items-center gap-4 p-5 transition-colors hover:bg-white/[0.04] sm:p-6 [&::-webkit-details-marker]:hidden">
                        <span className={`${h} flex h-12 w-12 flex-none items-center justify-center rounded-xl text-lg font-bold italic ${i === 0 ? "bg-[#D21F3C]" : "bg-white/10"}`}>{t.callups!.length - i}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-snug">{c.title}</span>
                          <span className="mt-0.5 block text-xs text-white/55">
                            {c.period}
                            {c.venue ? ` · ${c.venue}` : ""} · {c.players.length} คน
                          </span>
                        </span>
                        <ChevronDown className={`h-5 w-5 flex-none text-[#CDBB7E] transition-transform duration-300 ${fx.ease} group-open/d:rotate-180`} />
                      </summary>
                      <div className={`${fx.detailsBody} border-t border-white/[0.07] px-5 pb-5 sm:px-6`}>
                        <ol className="mt-4 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                          {c.players.map((p, k) => (
                            <li key={p.name + k} className="flex items-baseline gap-3 border-b border-white/[0.06] py-2 text-sm">
                              <span className="w-6 flex-none text-right text-xs text-white/35">{k + 1}</span>
                              <span className="min-w-0 flex-1">
                                <span className="font-medium">{p.name}</span>
                                <span className="block truncate text-xs text-white/50">
                                  {p.pos ? POS_LABEL[p.pos] : "ไม่ระบุตำแหน่ง"}
                                  {p.club ? ` · ${p.club}` : ""}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </details>
                  </Reveal>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* ===== ทำเนียบโค้ช (ทีมหญิง / ฟุตซอล) ===== */}
        {t.coaches && t.coaches.length > 0 && (
          <section id="coaches" className="scroll-mt-24">
            <Reveal>
              <CsTitle eyebrow="Head Coaches" title="ทำเนียบหัวหน้าผู้ฝึกสอน" ghost="Coaches" />
            </Reveal>
            <Reveal className="mt-10">
              <Carousel label="ทำเนียบหัวหน้าผู้ฝึกสอน">
                {[...t.coaches].reverse().map((c, i) => (
                  <div key={c.name + c.period} className={`w-60 flex-none snap-start rounded-2xl p-5 ring-1 ${i === 0 ? "bg-[#D21F3C] ring-[#D21F3C]" : "bg-white/[0.04] ring-white/[0.08]"}`}>
                    <p className={`text-xs ${i === 0 ? "text-white/80" : "text-[#CDBB7E]"}`}>{i === 0 ? "ปัจจุบัน" : c.period}</p>
                    <p className={`${h} mt-2 text-xl font-bold uppercase italic leading-snug`}>{c.name}</p>
                    <p className={`mt-1 text-xs ${i === 0 ? "text-white/80" : "text-white/50"}`}>{[c.country, i === 0 ? c.period : null].filter(Boolean).join(" · ")}</p>
                  </div>
                ))}
              </Carousel>
            </Reveal>
          </section>
        )}

        {/* ===== ข่าว ===== */}
        {news.length > 0 && (
          <section id="news" className="scroll-mt-24">
            <Reveal>
              <CsTitle
                eyebrow="News"
                title={`ข่าว${women ? "ทีมชาติหญิง" : "ทีมชาติชาย"}`}
                ghost="News"
                action={
                  <Link href="/chang-suek/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                    ข่าวช้างศึกทั้งหมด <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </Reveal>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {news.map((a, i) => (
                <Reveal key={a.id} delay={i * 70}>
                  <Link href={csNewsHref(a.id)} className="group block overflow-hidden rounded-[1.5rem] bg-white/[0.04] ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08]">
                    <span className="relative block aspect-16/10 overflow-hidden bg-white/10">
                      {a.thumb && <Image src={a.thumb} alt="" fill sizes="(min-width: 1024px) 26rem, 50vw" className={`object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />}
                    </span>
                    <span className="block p-5">
                      <span className="text-xs text-[#CDBB7E]">{faNewsDate(a.date)}</span>
                      <span className="mt-1 line-clamp-3 block font-semibold leading-snug">{a.title}</span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        <p className="text-xs leading-relaxed text-white/45">
          ข้อมูล ณ {CS_UPDATED} · {t.source === "fa" ? "รายชื่อนักเตะจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ · วันเกิด/จำนวนนัด/ตารางแข่งอ้างอิง Wikipedia" : "ข้อมูลอ้างอิง Wikipedia และข่าวทางการของสมาคมฯ"} · ภาพบุคคลบางส่วนจาก Wikimedia Commons —{" "}
          <Link href="/chang-suek/credits" className="font-semibold text-white/80 hover:text-white hover:underline">
            เครดิตภาพและแหล่งข้อมูล
          </Link>
        </p>
      </div>
    </CsShell>
  );
}
