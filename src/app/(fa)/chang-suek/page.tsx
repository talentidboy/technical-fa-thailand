import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Trophy, Users } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { CsHero } from "@/components/changsuek/CsHero";
import {
  FixtureRow,
  PersonPhoto,
  TeamTabs,
  headCoach,
} from "@/components/changsuek/CsUi";
import { BTN_SOFT, CARD, Eyebrow, NewsCard, h } from "@/components/fa-home/ui";
import {
  CS_CLUB_STATS,
  CS_COACHES,
  CS_LEVELS,
  CS_PLAYER_STATS,
  CS_SUMMARY,
  CS_TEAMS,
  CS_UPDATED,
} from "@/lib/changsuek";
import { FA_ARTICLES, faArticleHref } from "@/lib/fa-articles";
import { faMeta, faNewsDate } from "@/lib/fa-home";

export const metadata = faMeta({
  title: "ช้างศึก ทีมชาติไทยทุกชุด",
  description:
    "ช้างศึก — ทีมชาติไทยทุกชุด ชาย หญิง เยาวชน ฟุตซอล ฟุตบอลชายหาด: รายชื่อนักเตะ ทีมงาน ตารางและผลการแข่งขัน ข่าว และทำเนียบหัวหน้าผู้ฝึกสอนตั้งแต่ พ.ศ. 2499",
  path: "/chang-suek",
  image: "/changsuek/crest.webp",
});

// คำนวณ "นัดถัดไป" ใหม่ทุกชั่วโมง
export const revalidate = 3600;

const GROUPS = ["ฟุตบอลชาย", "ฟุตบอลหญิง", "ฟุตซอล", "ฟุตบอลชายหาด"];

// ช้างศึก — ศูนย์รวมทีมชาติไทยทุกชุด (แบบหน้า national teams ของสมาคมฟุตบอลต่างประเทศ ในโทนของเรา)
// ข้อมูล: src/lib/changsuek.ts (ไฟล์รายชื่อของสมาคมฯ + Wikipedia) · ข่าว: src/lib/fa-articles.ts (หมวดทีมชาติ)
export default function ChangsuekPage() {
  const today = new Date().toISOString().slice(0, 10);
  const all = CS_TEAMS.flatMap((t) =>
    t.fixtures.map((f) => ({ f, team: t.short })),
  );
  const upcoming = all
    .filter(({ f }) => !f.score && (!f.date || f.date >= today))
    .sort((a, b) => (a.f.date ?? "9999").localeCompare(b.f.date ?? "9999"))
    .slice(0, 6);
  const results = all
    .filter(({ f }) => f.score)
    .sort((a, b) => (b.f.date ?? "").localeCompare(a.f.date ?? ""))
    .slice(0, 6);
  const news = FA_ARTICLES.filter((a) => a.tag).slice(0, 6);
  const players = CS_SUMMARY.reduce((n, r) => n + r.entries, 0);
  const current = CS_COACHES[CS_COACHES.length - 1];

  return (
    <div className="pb-6">
      <CsHero
        eyebrow="Changsuek · Thailand National Teams"
        title="ช้างศึก"
        sub="ทีมชาติไทยทุกชุด — ฟุตบอลชาย หญิง เยาวชน ฟุตซอล และฟุตบอลชายหาด รายชื่อนักเตะชุดล่าสุด ทีมงาน ตารางและผลการแข่งขัน ข่าว และทำเนียบหัวหน้าผู้ฝึกสอนตั้งแต่ พ.ศ. 2499"
      >
        <dl className="grid max-w-xl grid-cols-3 gap-2 sm:gap-3">
          {[
            { v: CS_TEAMS.length, l: "ทีมชาติทุกชุด" },
            {
              v: players.toLocaleString("en-US"),
              l: "รายชื่อที่ถูกเรียกตัว ปี 2025–26",
            },
            { v: CS_COACHES.length, l: "ยุคหัวหน้าผู้ฝึกสอนชุดใหญ่" },
          ].map((s) => (
            <div
              key={s.l}
              className="flex flex-col-reverse rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-md sm:p-4"
            >
              <dt className="mt-1 text-[11px] leading-snug text-white/70 sm:text-xs">
                {s.l}
              </dt>
              <dd
                className={`${h} text-xl font-semibold text-[#CDBB7E] sm:text-3xl`}
              >
                {s.v}
              </dd>
            </div>
          ))}
        </dl>
      </CsHero>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-8 sm:space-y-20 sm:px-6">
        <TeamTabs teams={CS_TEAMS} />

        {/* ทีมชาติทุกชุด */}
        {GROUPS.map((g) => {
          const teams = CS_TEAMS.filter((t) => t.group === g);
          if (!teams.length) return null;
          return (
            <section key={g}>
              <Reveal>
                <Eyebrow>Teams</Eyebrow>
                <h2
                  className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
                >
                  {g}
                </h2>
              </Reveal>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {teams.map((t) => {
                  const coach = headCoach(t);
                  return (
                    <li key={t.slug}>
                      <Link
                        href={`/chang-suek/${t.slug}`}
                        className={`group flex h-full flex-col overflow-hidden ${CARD} transition-transform duration-300 hover:-translate-y-1`}
                      >
                        <div className="relative flex items-end gap-4 overflow-hidden bg-[#0C3A5D] p-5 text-white">
                          <span
                            aria-hidden
                            className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#D21F3C]/30 blur-2xl"
                          />
                          <span
                            className={`${h} relative text-3xl font-semibold leading-none`}
                          >
                            {t.short}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <p className="font-semibold leading-snug text-[#0C3A5D]">
                            {t.name}
                          </p>
                          {coach && (
                            <p className="mt-1 text-sm text-slate-500">
                              หัวหน้าผู้ฝึกสอน: {coach.name}
                            </p>
                          )}
                          {t.squadNote && (
                            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">
                              ชุดล่าสุด: {t.squadNote}
                            </p>
                          )}
                          <span className="mt-auto flex items-center justify-between pt-4 text-sm font-semibold text-[#7D6B2C]">
                            <span className="flex items-center gap-1.5">
                              <Users className="h-4 w-4" />{" "}
                              {t.players.length
                                ? `${t.players.length} คน`
                                : "ข้อมูลทีม"}
                            </span>
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {/* นัดถัดไป + ผลล่าสุด */}
        <section className="grid gap-10 lg:grid-cols-2">
          <div>
            <Reveal>
              <Eyebrow>Fixtures</Eyebrow>
              <h2 className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D]`}>
                โปรแกรมถัดไป
              </h2>
            </Reveal>
            <ul className="mt-6 space-y-3">
              {upcoming.length ? (
                upcoming.map(({ f, team }, i) => (
                  <FixtureRow key={i} f={f} team={team} />
                ))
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
              <h2 className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D]`}>
                ผลการแข่งขันล่าสุด
              </h2>
            </Reveal>
            <ul className="mt-6 space-y-3">
              {results.map(({ f, team }, i) => (
                <FixtureRow key={i} f={f} team={team} />
              ))}
            </ul>
          </div>
        </section>

        {/* ข่าวช้างศึก */}
        <section>
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Changsuek News</Eyebrow>
              <h2
                className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
              >
                ข่าวช้างศึก
              </h2>
            </div>
            <Link href="/news" className={BTN_SOFT}>
              ข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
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
                  tag:
                    a.tag === "National Team Women" ? "ทีมชาติหญิง" : "ทีมชาติชาย",
                }}
              />
            ))}
          </div>
        </section>

        {/* สถิติการเรียกตัว 2025–2026 */}
        <section>
          <Reveal>
            <Eyebrow>Call-up Statistics 2025–2026</Eyebrow>
            <h2
              className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}
            >
              สถิติการเรียกตัวทีมชาติชาย
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-500">
              ชุดใหญ่ถึง U15 ปี 2025–2026 นับรวมทั้งชุดเก็บตัวและชุดแข่งขันจริง (1 ครั้งต่อ 1
              รายชื่อในแต่ละประกาศ)
            </p>
          </Reveal>
          <Reveal className={`mt-6 overflow-x-auto ${CARD}`}>
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  {[
                    "ระดับ",
                    "ชุด / ประกาศ",
                    "รายชื่อรวม (ครั้ง)",
                    "นักเตะ (คน)",
                    "สโมสร/ต้นสังกัด",
                    "สโมสรไทย",
                    "โรงเรียน",
                    "ต่างประเทศ",
                  ].map((x) => (
                    <th key={x} className="px-4 py-3 font-medium first:pl-6">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CS_SUMMARY.map((r) => {
                  const t = CS_TEAMS.find(
                    (x) =>
                      x.short === r.level ||
                      (r.level === "ชุดใหญ่" && x.key === "men"),
                  );
                  return (
                    <tr key={r.level} className="border-t border-[#E6E1D3]">
                      <td className="px-4 py-3 pl-6 font-semibold text-[#0C3A5D]">
                        {t ? (
                          <Link
                            href={`/chang-suek/${t.slug}`}
                            className="hover:underline"
                          >
                            {r.level}
                          </Link>
                        ) : (
                          r.level
                        )}
                      </td>
                      <td className="px-4 py-3">{r.callups}</td>
                      <td className="px-4 py-3">{r.entries}</td>
                      <td className="px-4 py-3">{r.players}</td>
                      <td className="px-4 py-3">{r.clubs}</td>
                      <td className="px-4 py-3">{r.thai}</td>
                      <td className="px-4 py-3">{r.school}</td>
                      <td className="px-4 py-3">{r.abroad}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Reveal>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Reveal className={`p-6 ${CARD}`}>
              <p className={`${h} text-xl font-medium text-[#0C3A5D]`}>
                นักเตะที่ถูกเรียกตัวมากที่สุด
              </p>
              <ol className="mt-4 divide-y divide-[#E6E1D3]">
                {CS_PLAYER_STATS.slice(0, 10).map((p) => (
                  <li key={p.name} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#F6F4EE] text-xs font-semibold text-[#0C3A5D]">
                      {p.rank}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[#0C3A5D]">
                        {p.name}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {p.pos} · {p.club} ·{" "}
                        {CS_LEVELS.filter((l) => p.byLevel[l])
                          .map((l) => `${l} ${p.byLevel[l]}`)
                          .join(" / ")}
                      </span>
                    </span>
                    <span
                      className={`${h} flex-none text-lg font-semibold text-[#7D6B2C]`}
                    >
                      {p.total}
                    </span>
                  </li>
                ))}
              </ol>
            </Reveal>
            <Reveal delay={80} className={`p-6 ${CARD}`}>
              <p className={`${h} text-xl font-medium text-[#0C3A5D]`}>
                สโมสร/ต้นสังกัดที่ส่งนักเตะมากที่สุด
              </p>
              <ol className="mt-4 divide-y divide-[#E6E1D3]">
                {CS_CLUB_STATS.slice(0, 10).map((c) => (
                  <li key={c.club} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#F6F4EE] text-xs font-semibold text-[#0C3A5D]">
                      {c.rank}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[#0C3A5D]">
                        {c.club}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {c.type} · {c.players} คน · มากสุด {c.top}
                      </span>
                    </span>
                    <span
                      className={`${h} flex-none text-lg font-semibold text-[#7D6B2C]`}
                    >
                      {c.total}
                    </span>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        {/* ทำเนียบโค้ช */}
        <section>
          <Reveal className="relative isolate grid gap-8 overflow-hidden rounded-[2rem] bg-[#0C3A5D] p-7 text-white sm:rounded-[2.5rem] sm:p-12 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-center">
            <span
              aria-hidden
              className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#9B8740]/25 blur-3xl"
            />
            <div className="group mx-auto w-56 overflow-hidden rounded-3xl ring-4 ring-white/10 lg:w-full">
              <PersonPhoto p={current} sizes="18rem" />
            </div>
            <div>
              <Eyebrow dark>Head Coaches since 1956</Eyebrow>
              <h2 className={`${h} mt-3 text-3xl font-semibold sm:text-4xl`}>
                ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย
              </h2>
              <p className="mt-3 max-w-xl leading-relaxed text-white/75">
                ตั้งแต่ {CS_COACHES[0].name} ({CS_COACHES[0].period}) จนถึง{" "}
                {current.name} หัวหน้าผู้ฝึกสอนคนปัจจุบัน รวม {CS_COACHES.length} ยุค
                พร้อมสถิติและผลงาน
              </p>
              <div className="mt-6 flex -space-x-3">
                {CS_COACHES.filter((c) => c.photo)
                  .slice(-8)
                  .map((c) => (
                    <span
                      key={c.name + c.period}
                      className="relative h-12 w-12 overflow-hidden rounded-full ring-2 ring-[#0C3A5D]"
                    >
                      <Image
                        src={c.photo!.src}
                        alt={c.name}
                        fill
                        sizes="48px"
                        className="object-cover object-top"
                      />
                    </span>
                  ))}
              </div>
              <Link
                href="/chang-suek/coaches"
                className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#9B8740] px-6 text-sm font-semibold text-[#051A2B] hover:bg-[#B19C55]"
              >
                <Trophy className="h-4 w-4" /> ดูทำเนียบโค้ชทั้งหมด
              </Link>
            </div>
          </Reveal>
        </section>

        <p className="text-xs leading-relaxed text-slate-500">
          ข้อมูล ณ {CS_UPDATED} · รายชื่อทีมชาติชายจากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ ·
          ข้อมูลทีมอื่นและทำเนียบโค้ชอ้างอิง Wikipedia · ภาพบุคคลบางส่วนจาก Wikimedia
          Commons —{" "}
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
