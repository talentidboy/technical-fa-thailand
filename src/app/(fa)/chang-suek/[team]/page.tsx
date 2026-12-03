import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { CsHero } from "@/components/changsuek/CsHero";
import {
  FixtureRow,
  POS_LABEL,
  POS_ORDER,
  PersonPhoto,
  PlayerCard,
  StaffCard,
  TeamTabs,
  headCoach,
} from "@/components/changsuek/CsUi";
import { CARD, Eyebrow, NewsCard, h } from "@/components/fa-home/ui";
import { CS_TEAMS, CS_UPDATED, csTeam } from "@/lib/changsuek";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";
import { faMeta, faNewsDate } from "@/lib/fa-home";

export const revalidate = 3600;
export const dynamicParams = false;
export function generateStaticParams() {
  return CS_TEAMS.map((t) => ({ team: t.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ team: string }>;
}) {
  const t = csTeam((await params).team);
  if (!t) return { title: "ไม่พบทีม" };
  return faMeta({
    title: `${t.name} — ช้างศึก`,
    description: `${t.name}: รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน${t.callups?.length ? " และประวัติการเรียกตัว" : ""}`,
    path: `/chang-suek/${t.slug}`,
    image: "/changsuek/crest.webp",
  });
}

// หน้าทีมชาติแต่ละชุด: รายชื่อนักเตะชุดล่าสุด (แยกตำแหน่ง) · ทีมงาน · ตารางและผลการแข่งขัน · ประวัติการเรียกตัว · ทำเนียบโค้ช · ข่าว
export default async function TeamPage({
  params,
}: {
  params: Promise<{ team: string }>;
}) {
  const t = csTeam((await params).team);
  if (!t) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = t.fixtures
    .filter((f) => !f.score && (!f.date || f.date >= today))
    .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const results = t.fixtures
    .filter((f) => f.score)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const coach = headCoach(t);
  const women = /หญิง/.test(t.group);
  const futsalOrBeach = /ฟุตซอล|ชายหาด/.test(t.group);
  const news = futsalOrBeach
    ? []
    : FA_ARTICLES.filter(
        (a) => a.tag === (women ? "National Team Women" : "National Team Men"),
      ).slice(0, 3);
  const sections = [
    t.players.length && { id: "squad", label: "รายชื่อนักเตะ" },
    t.staff.length && { id: "staff", label: "ทีมงาน" },
    t.fixtures.length && { id: "fixtures", label: "ตารางแข่ง" },
    t.callups?.length && { id: "callups", label: "ประวัติการเรียกตัว" },
    t.coaches?.length && { id: "coaches", label: "ทำเนียบโค้ช" },
    news.length && { id: "news", label: "ข่าว" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <div className="pb-6">
      <CsHero
        eyebrow={`ช้างศึก · ${t.group}`}
        title={t.name}
        crumbs={[{ href: "/chang-suek", label: "ช้างศึก" }]}
        sub={t.squadNote ? <>ชุดล่าสุด: {t.squadNote}</> : undefined}
      >
        <div className="flex flex-wrap items-center gap-3">
          {coach && (
            <span className="flex items-center gap-3 rounded-full bg-white/10 py-1.5 pl-1.5 pr-5 ring-1 ring-white/15 backdrop-blur-md">
              <span className="group relative h-11 w-11 overflow-hidden rounded-full">
                <PersonPhoto p={coach} sizes="44px" />
              </span>
              <span>
                <span className="block text-[11px] text-white/60">
                  หัวหน้าผู้ฝึกสอน
                </span>
                <span className="block text-sm font-semibold">
                  {coach.name}
                </span>
              </span>
            </span>
          )}
          {t.players.length > 0 && (
            <span className="rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15">
              {t.players.length} นักเตะ
            </span>
          )}
          {t.callups && (
            <span className="rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15">
              เรียกตัว {t.callups.length} ครั้ง (2025–26)
            </span>
          )}
        </div>
      </CsHero>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-8 sm:space-y-20 sm:px-6">
        <div className="space-y-3">
          <TeamTabs teams={CS_TEAMS} active={t.slug} />
          {sections.length > 1 && (
            <nav aria-label="ในหน้านี้" className="flex flex-wrap gap-2 text-sm">
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="rounded-full px-3 py-1 font-medium text-[#7D6B2C] ring-1 ring-[#9B8740]/30 hover:bg-white"
                >
                  {s.label}
                </a>
              ))}
            </nav>
          )}
        </div>

        {/* รายชื่อนักเตะ */}
        <section id="squad" className="scroll-mt-24">
          <Reveal>
            <Eyebrow>Squad</Eyebrow>
            <h2
              className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
            >
              รายชื่อนักเตะชุดล่าสุด
            </h2>
            {t.squadNote && (
              <p className="mt-2 text-sm text-slate-500">{t.squadNote}</p>
            )}
          </Reveal>
          {t.players.length === 0 ? (
            <p className="mt-6 rounded-3xl bg-white p-6 text-sm text-slate-500 ring-1 ring-black/5">
              ยังไม่มีรายชื่อนักเตะชุดล่าสุดของทีมนี้ในระบบ
            </p>
          ) : (
            POS_ORDER.map((pos) => {
              const list = t.players.filter((p) => p.pos === pos);
              if (!list.length) return null;
              return (
                <div key={pos ?? "none"} className="mt-8">
                  <p
                    className={`${h} flex items-center gap-3 text-xl font-medium text-[#0C3A5D]`}
                  >
                    {pos ? POS_LABEL[pos] : "ไม่ระบุตำแหน่ง"}
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#7D6B2C] ring-1 ring-black/5">
                      {list.length}
                    </span>
                  </p>
                  <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
                    {list.map((p) => (
                      <PlayerCard key={p.name} p={p} />
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </section>

        {/* ทีมงาน */}
        {t.staff.length > 0 && (
          <section id="staff" className="scroll-mt-24">
            <Reveal>
              <Eyebrow>Staff</Eyebrow>
              <h2
                className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
              >
                ทีมงานผู้ฝึกสอนและเจ้าหน้าที่
              </h2>
            </Reveal>
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
              {t.staff.flatMap((r) =>
                r.people.map((p) => (
                  <StaffCard key={r.role + p.name} p={p} role={r.role} />
                )),
              )}
            </ul>
          </section>
        )}

        {/* ตารางและผลการแข่งขัน */}
        {t.fixtures.length > 0 && (
          <section
            id="fixtures"
            className="scroll-mt-24 grid gap-10 lg:grid-cols-2"
          >
            <div>
              <Reveal>
                <Eyebrow>Fixtures</Eyebrow>
                <h2
                  className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D]`}
                >
                  โปรแกรมการแข่งขัน
                </h2>
              </Reveal>
              <ul className="mt-6 space-y-3">
                {upcoming.length ? (
                  upcoming.map((f, i) => <FixtureRow key={i} f={f} />)
                ) : (
                  <li className="rounded-3xl bg-white p-6 text-sm text-slate-500 ring-1 ring-black/5">
                    ยังไม่มีโปรแกรมที่ประกาศ
                  </li>
                )}
              </ul>
            </div>
            <div>
              <Reveal>
                <Eyebrow>Results</Eyebrow>
                <h2
                  className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D]`}
                >
                  ผลการแข่งขัน
                </h2>
              </Reveal>
              <ul className="mt-6 space-y-3">
                {results.length ? (
                  results.map((f, i) => <FixtureRow key={i} f={f} />)
                ) : (
                  <li className="rounded-3xl bg-white p-6 text-sm text-slate-500 ring-1 ring-black/5">
                    ยังไม่มีผลการแข่งขัน
                  </li>
                )}
              </ul>
            </div>
          </section>
        )}

        {/* ประวัติการเรียกตัว */}
        {t.callups && t.callups.length > 0 && (
          <section id="callups" className="scroll-mt-24">
            <Reveal>
              <Eyebrow>Call-ups 2025–2026</Eyebrow>
              <h2
                className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
              >
                ประวัติการเรียกตัว {t.short}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                ทุกชุดประกาศ (ชุดเก็บตัวและชุดแข่งขัน) ปี 2025–2026 ล่าสุดอยู่บนสุด
              </p>
            </Reveal>
            <div className="mt-6 space-y-3">
              {[...t.callups].reverse().map((c, i) => (
                <details
                  key={c.title + c.period}
                  open={i === 0}
                  className={`group/d overflow-hidden ${CARD}`}
                >
                  <summary className="flex cursor-pointer list-none items-center gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
                    <span
                      className={`${h} flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#0C3A5D] text-sm font-semibold text-white`}
                    >
                      {t.callups!.length - i}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug text-[#0C3A5D]">
                        {c.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {c.period}
                        {c.venue ? ` · ${c.venue}` : ""} · {c.players.length} คน
                      </span>
                    </span>
                    <ChevronDown className="h-5 w-5 flex-none text-[#7D6B2C] transition-transform group-open/d:rotate-180" />
                  </summary>
                  <div className="border-t border-[#E6E1D3] px-5 pb-5 sm:px-6">
                    <ol className="mt-4 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                      {c.players.map((p, k) => (
                        <li
                          key={p.name + k}
                          className="flex items-baseline gap-3 border-b border-[#F0ECE1] py-2 text-sm"
                        >
                          <span className="w-6 flex-none text-right text-xs text-slate-400">
                            {k + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="font-medium text-[#0C3A5D]">
                              {p.name}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {p.pos ? POS_LABEL[p.pos] : "ไม่ระบุตำแหน่ง"}
                              {p.club ? ` · ${p.club}` : ""}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* ทำเนียบโค้ช (ทีมหญิง / ฟุตซอล) */}
        {t.coaches && t.coaches.length > 0 && (
          <section id="coaches" className="scroll-mt-24">
            <Reveal>
              <Eyebrow>Head Coaches</Eyebrow>
              <h2
                className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
              >
                ทำเนียบหัวหน้าผู้ฝึกสอน
              </h2>
            </Reveal>
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {t.coaches.map((c, i) => (
                <li
                  key={c.name + c.period}
                  className={`group flex items-center gap-4 rounded-3xl p-3 ${i === t.coaches!.length - 1 ? "bg-[#0C3A5D] text-white" : "bg-white ring-1 ring-black/5"}`}
                >
                  <span className="w-16 flex-none overflow-hidden rounded-2xl">
                    <PersonPhoto p={c} sizes="64px" />
                  </span>
                  <span className="min-w-0">
                    <span className={`${h} block font-medium leading-snug`}>
                      {c.name}
                    </span>
                    <span
                      className={`block text-xs ${i === t.coaches!.length - 1 ? "text-[#CDBB7E]" : "text-[#7D6B2C]"}`}
                    >
                      {c.period}
                    </span>
                    {c.country && (
                      <span
                        className={`block text-xs ${i === t.coaches!.length - 1 ? "text-white/60" : "text-slate-500"}`}
                      >
                        {c.country}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* ข่าว */}
        {news.length > 0 && (
          <section id="news" className="scroll-mt-24">
            <Reveal>
              <Eyebrow>News</Eyebrow>
              <h2
                className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
              >
                ข่าว{women ? "ทีมชาติหญิง" : "ทีมชาติชาย"}
              </h2>
            </Reveal>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {news.map((a) => (
                <NewsCard
                  key={a.id}
                  n={{
                    key: a.id,
                    title: a.title,
                    date: faNewsDate(a.date),
                    image: a.thumb,
                    href: faArticleHref(a.id),
                    external: false,
                  }}
                />
              ))}
            </div>
          </section>
        )}

        <p className="text-xs leading-relaxed text-slate-500">
          ข้อมูล ณ {CS_UPDATED} ·{" "}
          {t.source === "fa"
            ? "รายชื่อนักเตะจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ · วันเกิด/จำนวนนัด/ตารางแข่งอ้างอิง Wikipedia"
            : "ข้อมูลอ้างอิง Wikipedia และข่าวทางการของสมาคมฯ"}{" "}
          · ภาพบุคคลบางส่วนจาก Wikimedia Commons —{" "}
          <Link
            href="/chang-suek/credits"
            className="font-semibold text-[#0C3A5D] hover:underline"
          >
            เครดิตภาพและแหล่งข้อมูล
          </Link>
        </p>
      </div>
    </div>
  );
}
