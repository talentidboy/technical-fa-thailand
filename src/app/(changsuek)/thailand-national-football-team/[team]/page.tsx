import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowRight, ChevronDown, Repeat2 } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { Carousel, CountUp, FormGuide, PositionFilter, Tabs } from "@/components/changsuek/CsMotion";
import { CsLineup } from "@/components/changsuek/CsLineup";
import { CrestMark, PitchLines } from "@/components/changsuek/CsTeamArt";
import { CREST, Crumbs, CsShell, CsTitle, FixtureRow, MatchCard, POS_LABEL, PlayerCard, StaffCard, csNewsHref, formOf, h, headCoach, nextOf, resultsOf } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { CS_TEAMS } from "@/lib/changsuek";
import { faNtNews, faNtUpdated, faTeam } from "@/lib/fa-cms/store";
import { csBadge, csCat, csTeamPhoto, csTitle, lineupOf } from "@/lib/changsuek-media";
import { faMeta, faNewsDate } from "@/lib/fa-home";
import { NT_MEN, NT_NAME, NT_NEWS, NT_WOMEN, ntTag } from "@/lib/nt-labels";

export const revalidate = 3600;
export const dynamicParams = false;
export function generateStaticParams() {
  return CS_TEAMS.map((t) => ({ team: t.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ team: string }> }) {
  const t = await faTeam((await params).team);
  if (!t) return { title: "ไม่พบทีม" };
  return faMeta({ title: `${t.name} — ${NT_NAME}`, description: `${t.name}: รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน${t.callups?.length ? " และประวัติการเรียกตัว" : ""}`, path: `/thailand-national-football-team/${t.slug}`, image: "/changsuek/crest.webp" });
}

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5";

// สีพื้นหัวหน้าทีมตามประเภท
const HERO_BG = {
  men: "bg-[radial-gradient(110%_80%_at_75%_0%,#1b4178_0%,#050E1A_70%)]",
  women: "bg-[radial-gradient(110%_80%_at_75%_0%,#6e1f45_0%,#050E1A_70%)]",
  futsal: "bg-[radial-gradient(110%_80%_at_75%_0%,#0d5558_0%,#050E1A_70%)]",
  beach: "bg-[radial-gradient(110%_80%_at_75%_0%,#73491f_0%,#050E1A_70%)]",
} as const;

// หน้าทีมชาติแต่ละชุด — ไม่มีโมชันตกแต่ง
// ส่วนบน: ชุดที่มีภาพไดคัด = แถวนักเตะตัวใหญ่หลังป้ายชุดตัวโต (ภาพทีมย้ายไปคู่กับตัวเลขสรุป) · ชุดอื่น = ป้ายชุดตัวโต + ภาพทีม (หรือตราช้างศึก)
// · นัดถัดไป/ผลล่าสุด · ตัวเลขนับขึ้น · นักเตะกรองตามตำแหน่ง · ทีมงาน · โปรแกรม/ผล (แท็บ) · ประวัติการเรียกตัว · ทำเนียบโค้ช · ข่าว
// รายชื่อทีม (ที่อยู่หน้า) คงที่ตามโค้ด · เนื้อหาของทีมแก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin/teams)
export default async function TeamPage({ params }: { params: Promise<{ team: string }> }) {
  const [t, ntNews, CS_UPDATED] = await Promise.all([faTeam((await params).team), faNtNews(), faNtUpdated()]);
  if (!t) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = nextOf(t, today);
  const results = resultsOf(t);
  const coach = headCoach(t);
  const women = /หญิง/.test(t.group);
  const futsalOrBeach = /ฟุตซอล|ชายหาด/.test(t.group);
  const news = futsalOrBeach ? [] : ntNews.filter((a) => a.tag === (women ? "National Team Women" : "National Team Men")).slice(0, 3);
  const wdl = { W: results.filter((f) => f.result === "W").length, D: results.filter((f) => f.result === "D").length, L: results.filter((f) => f.result === "L").length };
  const form = formOf(t);
  const staff = t.staff.flatMap((r) => r.people.map((p) => ({ p, role: r.role })));
  const posGroups = [
    { key: "all", label: "ทั้งหมด", count: t.players.length },
    ...(["GK", "DF", "MF", "FW"] as const).map((k) => ({ key: k, label: POS_LABEL[k], count: t.players.filter((p) => p.pos === k).length })),
    ...(t.players.some((p) => !p.pos) ? [{ key: "none", label: "ไม่ระบุ", count: t.players.filter((p) => !p.pos).length }] : []),
  ].filter((g) => g.count > 0);
  const cat = csCat(t);
  const badge = csBadge(t);
  const photo = csTeamPhoto(t);
  const lineup = lineupOf(t);
  const poster = lineup.length >= 5;
  const line1 = cat === "women" ? NT_WOMEN : cat === "men" ? NT_MEN : t.key === "wfutsal" ? "ฟุตซอลหญิง ทีมชาติไทย" : "ทีมชาติไทย";
  const stats = [
    { k: "นักเตะชุดล่าสุด", v: t.players.length, show: t.players.length > 0 },
    { k: "ชนะ", v: wdl.W, show: results.length > 0, c: "text-emerald-400" },
    { k: "เสมอ / แพ้", v: null, show: results.length > 0, d: `${wdl.D} / ${wdl.L}` },
    { k: "ทีมงาน", v: staff.length, show: staff.length > 0 },
  ]
    .filter((s) => s.show)
    .slice(0, 4);

  // โค้ช · ฟอร์ม · ปุ่มไปรายชื่อ (ใช้ทั้งสองแบบของส่วนบน)
  const meta = (
    <>
      {coach && (
        <span className="flex items-center gap-3 rounded-full bg-white/[0.07] py-1.5 pl-1.5 pr-5 ring-1 ring-white/10">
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
        <span className="flex min-h-14 items-center gap-3 rounded-full bg-white/[0.07] py-1.5 pl-4 pr-1.5 ring-1 ring-white/10">
          <span className="text-[11px] text-white/55">ฟอร์ม</span>
          <FormGuide results={form} />
        </span>
      )}
      {t.players.length > 0 && (
        <a href="#squad" className="inline-flex min-h-14 items-center gap-2 rounded-full bg-[#D21F3C] px-7 text-sm font-semibold transition-colors hover:bg-[#B5172F]">
          ดูรายชื่อนักเตะ <ArrowDown className="h-4 w-4" />
        </a>
      )}
    </>
  );

  return (
    <CsShell>
      {/* ===== ส่วนบน ===== */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className={`absolute inset-0 -z-10 ${HERO_BG[cat]} [mask-image:linear-gradient(to_bottom,black_70%,transparent)]`}>
          <PitchLines kind={cat} className="absolute inset-x-0 bottom-0 h-[80%] w-full text-white/[0.12] [transform:perspective(900px)_rotateX(50deg)_scale(1.3)]" />
        </div>
        <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Crumbs items={[{ href: "/thailand-national-football-team", label: NT_NAME }, { href: "/thailand-national-football-team/teams", label: "ทีมชาติ" }, { label: t.short }]} />
            <Link href={`/thailand-national-football-team/teams#${cat}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold ring-1 ring-white/20 transition-colors hover:bg-white hover:text-[#050E1A]">
              <Repeat2 className="h-4 w-4" /> เปลี่ยนทีม
            </Link>
          </div>

          {poster ? (
            /* แบบโปสเตอร์: ชื่อทีม · นักเตะตัวใหญ่หลังป้ายชุด · โค้ช/ฟอร์ม/ปุ่ม เรียงกลาง */
            <div className="pb-16 sm:pb-24">
              <div className="mt-8 text-center">
                <p className="flex items-center justify-center gap-3 text-sm font-semibold text-[#CDBB7E]">
                  <span aria-hidden className="h-1.5 w-8 -skew-x-[24deg] bg-[#D21F3C]" />
                  {NT_NAME} · {t.group}
                  <span aria-hidden className="h-1.5 w-8 -skew-x-[24deg] bg-[#D21F3C]" />
                </p>
                <h1 className={`${h} mt-4 text-4xl font-semibold leading-snug sm:text-6xl`}>{csTitle(t)}</h1>
                {t.squadNote && <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">ชุดล่าสุด: {t.squadNote}</p>}
              </div>
              <div className="mt-6 sm:mt-8">
                <CsLineup players={lineup} href="#squad" word={badge} priority />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">{meta}</div>
            </div>
          ) : (
            <div className="grid gap-14 pb-14 pt-12 sm:pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:items-center">
              <div>
                <p className="flex items-center gap-3 text-sm font-semibold text-[#CDBB7E]">
                  <span aria-hidden className="h-1.5 w-10 -skew-x-[24deg] bg-[#D21F3C]" />
                  {NT_NAME} · {t.group}
                </p>
                <h1 className={`${h} mt-6 font-semibold uppercase`}>
                  <span className="block text-2xl leading-relaxed text-white/90 sm:text-4xl">{line1}</span>
                  <span className="mt-3 block text-6xl leading-[1.05] sm:text-8xl lg:text-[6.5rem]">
                    <span className="bg-[linear-gradient(100deg,#b79f5a,#f4e7b5_35%,#cdbb7e_65%,#f4e7b5)] bg-clip-text text-transparent">{badge}</span>
                  </span>
                </h1>
                {t.squadNote && <p className="mt-6 max-w-xl leading-relaxed text-white/70">ชุดล่าสุด: {t.squadNote}</p>}
                <div className="mt-8 flex flex-wrap items-center gap-3">{meta}</div>
              </div>
              {photo ? (
                <div className="relative pb-3 pr-3 sm:pb-4 sm:pr-4">
                  <span aria-hidden className="absolute inset-0 left-6 top-6 rounded-[2rem] bg-[#D21F3C]" />
                  <div className="relative aspect-4/3 overflow-hidden rounded-[2rem] ring-1 ring-white/15">
                    <Image src={photo} alt={`ภาพ${t.name}`} fill priority sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover object-[50%_25%]" />
                  </div>
                </div>
              ) : (
                <CrestMark className="mx-auto w-full max-w-[18rem] sm:max-w-[26rem]" />
              )}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-24 px-4 pt-14 sm:space-y-32 sm:px-6 sm:pt-16">
        {/* ===== นัดถัดไป / ผลล่าสุด ===== */}
        {(upcoming[0] || results[0]) && (
          <div className={`grid gap-6 lg:gap-8 ${upcoming[0] && results[0] ? "lg:grid-cols-2" : "mx-auto w-full max-w-3xl"}`}>
            {upcoming[0] && (
              <MatchCard f={upcoming[0]} kind="next" />
            )}
            {results[0] && (
              <MatchCard f={results[0]} kind="last" />
            )}
          </div>
        )}

        {/* ===== ตัวเลขสรุป (แบบโปสเตอร์: คู่กับภาพทีม) ===== */}
        {poster && photo ? (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
            <figure>
              <div className="relative aspect-16/10 overflow-hidden rounded-[1.75rem] ring-1 ring-white/10">
                <Image src={photo} alt={`ภาพ${t.name}`} fill sizes="(min-width: 1024px) 44rem, 100vw" className="object-cover object-[50%_25%]" />
              </div>
              <figcaption className="mt-3 text-xs text-white/45">ภาพจากข่าวทางการของสมาคมฯ</figcaption>
            </figure>
            {stats.length > 0 && <StatList stats={stats} cols="grid-cols-2" />}
          </div>
        ) : (
          stats.length > 0 && <StatList stats={stats} cols="grid-cols-2 sm:grid-cols-4" />
        )}

        {/* ===== นักเตะ ===== */}
        <section id="squad" className="scroll-mt-24">
          <Reveal>
            <CsTitle eyebrow={t.squadNote ? t.squadNote.split(" · ")[0] : "Squad"} title="รายชื่อนักเตะ" />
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
              <CsTitle eyebrow="Staff" title="ทีมงานผู้ฝึกสอน" />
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
              <CsTitle eyebrow="Fixtures & Results" title="โปรแกรมและผลการแข่งขัน" />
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
              <CsTitle eyebrow="Call-ups 2025–2026" title={`ประวัติการเรียกตัว ${t.short}`} />
            </Reveal>
            <ol className="mt-10 space-y-3">
              {[...t.callups].reverse().map((c, i) => (
                <li key={c.title + c.period}>
                  <Reveal delay={Math.min(i, 6) * 40}>
                    <details open={i === 0} className="group/d overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08] open:bg-white/[0.06]">
                      <summary className="flex cursor-pointer list-none items-center gap-4 p-5 transition-colors hover:bg-white/[0.04] sm:p-6 [&::-webkit-details-marker]:hidden">
                        <span className={`${h} flex h-12 w-12 flex-none items-center justify-center rounded-xl text-lg font-semibold ${i === 0 ? "bg-[#D21F3C]" : "bg-white/10"}`}>{t.callups!.length - i}</span>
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
              <CsTitle eyebrow="Head Coaches" title="ทำเนียบหัวหน้าผู้ฝึกสอน" />
            </Reveal>
            <Reveal className="mt-10">
              <Carousel label="ทำเนียบหัวหน้าผู้ฝึกสอน">
                {[...t.coaches].reverse().map((c, i) => (
                  <div key={c.name + c.period} className={`w-60 flex-none snap-start rounded-2xl p-5 ring-1 ${i === 0 ? "bg-[#D21F3C] ring-[#D21F3C]" : "bg-white/[0.04] ring-white/[0.08]"}`}>
                    <p className={`text-xs ${i === 0 ? "text-white/80" : "text-[#CDBB7E]"}`}>{i === 0 ? "ปัจจุบัน" : c.period}</p>
                    <p className={`${h} mt-2 text-xl font-semibold uppercase leading-snug`}>{c.name}</p>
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
                title={`ข่าว${ntTag(women)}`}
                action={
                  <Link href="/thailand-national-football-team/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                    {NT_NEWS}ทั้งหมด <ArrowRight className="h-4 w-4" />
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
          ข้อมูล ณ {CS_UPDATED} · {t.source === "fa" ? "รายชื่อนักเตะจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ · วันเกิด/จำนวนนัด/ตารางแข่งอ้างอิง Wikipedia" : "ข้อมูลอ้างอิง Wikipedia และข่าวทางการของสมาคมฯ"} · ภาพบุคคลบางส่วนจาก Wikimedia Commons
        </p>
      </div>
    </CsShell>
  );
}

function StatList({ stats, cols }: { stats: { k: string; v: number | null; c?: string; d?: string }[]; cols: string }) {
  return (
    <dl className={`grid gap-x-6 gap-y-10 ${cols}`}>
      {stats.map((s) => (
        <div key={s.k} className="flex flex-col-reverse">
          <dt className="mt-3 text-sm text-white/55">{s.k}</dt>
          <dd className={`${h} text-6xl font-semibold leading-none sm:text-7xl ${s.c ?? ""}`}>{s.v != null ? <CountUp to={s.v} /> : s.d}</dd>
          <span aria-hidden className="mb-5 h-1 bg-linear-to-r from-[#D21F3C] to-transparent" />
        </div>
      ))}
    </dl>
  );
}
