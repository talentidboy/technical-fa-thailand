import Link from "next/link";
import { Rv } from "@/components/fa-home/FaMotion";
import { Reveal } from "@/components/g15/Reveal";
import { Donut, Podium } from "@/components/changsuek/CsChart";
import { CsPageHead } from "@/components/changsuek/CsPageHead";
import { CountUp, StatBar } from "@/components/changsuek/CsMotion";
import { CsShell, CsTitle, h } from "@/components/changsuek/CsUi";
import { CS_CLUB_STATS, CS_LEVELS, CS_PLAYER_STATS, CS_SUMMARY, CS_TEAMS, CS_UPDATED } from "@/lib/changsuek";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({ title: "สถิติการเรียกตัวทีมชาติ — ช้างศึก", description: "สถิติการเรียกตัวนักฟุตบอลทีมชาติไทยชาย ชุดใหญ่ถึง U15 ปี 2025–2026: นักเตะที่ติดทีมมากที่สุด และสโมสร/โรงเรียนที่ส่งนักเตะมากที่สุด", path: "/chang-suek/stats", image: "/changsuek/crest.webp" });

// สีของแต่ละรุ่นในแถบสถิติ (ชุดใหญ่ → U15)
const LV_COLOR: Record<string, string> = { ชุดใหญ่: "bg-[#D21F3C]", U23: "bg-[#FF7A45]", U20: "bg-[#CDBB7E]", U19: "bg-[#7CC4A4]", U17: "bg-[#4F8DF5]", U16: "bg-[#9B7BFF]", U15: "bg-[#E879C6]" };

// สถิติการเรียกตัว 2025–2026 (จากไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ): ตัวเลขรวม · เทียบรายรุ่น · นักเตะ 50 อันดับ · สโมสร 30 อันดับ
export default function StatsPage() {
  const total = CS_SUMMARY.reduce((n, r) => ({ callups: n.callups + r.callups, entries: n.entries + r.entries, thai: n.thai + r.thai, school: n.school + r.school, abroad: n.abroad + r.abroad }), { callups: 0, entries: 0, thai: 0, school: 0, abroad: 0 });
  const maxEntries = Math.max(...CS_SUMMARY.map((r) => r.entries));
  const maxClub = CS_CLUB_STATS[0]?.total ?? 1;
  const slugOf = (level: string) => CS_TEAMS.find((t) => t.short === level || (level === "ชุดใหญ่" && t.key === "men"))?.slug;
  return (
    <CsShell>
      <CsPageHead band={["CALL UPS", "2025", "2026", "CHANGSUEK"]} crumb="สถิติ" eyebrow="Call-up Statistics 2025–2026" title="สถิติช้างศึก" sub="การเรียกตัวนักฟุตบอลทีมชาติไทยชาย ชุดใหญ่ถึง U15 ปี 2025–2026 นับรวมชุดเก็บตัวและชุดแข่งขันจริง (1 ครั้งต่อ 1 รายชื่อในแต่ละประกาศ)">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { k: "ชุดประกาศ", v: total.callups },
            { k: "รายชื่อที่ถูกเรียก (ครั้ง)", v: total.entries },
            { k: "จากสโมสรไทย", v: total.thai },
            { k: "จากโรงเรียน · ต่างประเทศ", v: total.school + total.abroad },
          ].map((s, i) => (
            <Reveal key={s.k} delay={i * 60}>
              <div className="flex flex-col-reverse rounded-[1.5rem] bg-white/[0.05] p-5 ring-1 ring-white/10">
                <dt className="mt-1 text-xs text-white/55">{s.k}</dt>
                <dd className={`${h} text-5xl font-semibold leading-none`}>
                  <CountUp to={s.v} />
                </dd>
              </div>
            </Reveal>
          ))}
        </dl>
      </CsPageHead>

      <div className="mx-auto max-w-7xl space-y-24 px-4 sm:space-y-32 sm:px-6">
        {/* ต้นสังกัด (วงแหวน) + สามอันดับแรก (แท่นรางวัล) */}
        <section className="grid gap-16 lg:grid-cols-2 lg:gap-12">
          <Rv v="left">
            <CsTitle eyebrow="Where they play" title="ต้นสังกัดของผู้ถูกเรียก" />
            <div className="mt-10">
              <Donut
                unit="ครั้ง"
                parts={[
                  { label: "สโมสรไทย", value: total.thai, color: "#D21F3C" },
                  { label: "โรงเรียน", value: total.school, color: "#CDBB7E" },
                  { label: "ต่างประเทศ", value: total.abroad, color: "#4F8DF5" },
                  { label: "ไม่ระบุต้นสังกัด", value: total.entries - total.thai - total.school - total.abroad, color: "#64748B" },
                ].filter((x) => x.value > 0)}
              />
            </div>
          </Rv>
          <Rv v="right">
            <CsTitle eyebrow="Top Three" title="ติดทีมมากที่สุด" />
            <div className="mt-10">
              <Podium rows={CS_PLAYER_STATS.slice(0, 3).map((p) => ({ rank: p.rank, name: p.name, sub: p.club, value: p.total }))} />
            </div>
          </Rv>
        </section>

        {/* รายรุ่น */}
        <section>
          <Reveal>
            <CsTitle eyebrow="By Level" title="เทียบรายรุ่น" />
          </Reveal>
          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            {CS_SUMMARY.map((r, i) => {
              const slug = slugOf(r.level);
              const body = (
                <>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={`${h} flex-none whitespace-nowrap text-3xl font-semibold uppercase`}>{r.level}</p>
                    <p className="text-xs text-white/55">
                      {r.callups} ประกาศ · {r.players} คน · {r.clubs} สโมสร/โรงเรียน
                    </p>
                  </div>
                  <div className="mt-4">
                    <StatBar label="รายชื่อที่ถูกเรียก (ครั้ง)" value={r.entries} max={maxEntries} color={LV_COLOR[r.level] ?? "bg-[#D21F3C]"} />
                  </div>
                  <p className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-white/70">
                    <span className="rounded-full bg-white/[0.07] px-2 py-0.5">สโมสรไทย {r.thai}</span>
                    <span className="rounded-full bg-white/[0.07] px-2 py-0.5">โรงเรียน {r.school}</span>
                    <span className="rounded-full bg-white/[0.07] px-2 py-0.5">ต่างประเทศ {r.abroad}</span>
                  </p>
                </>
              );
              return (
                <Reveal key={r.level} delay={(i % 2) * 60}>
                  {slug ? (
                    <Link href={`/chang-suek/${slug}#callups`} className="block rounded-[1.5rem] bg-white/[0.04] p-6 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08]">
                      {body}
                    </Link>
                  ) : (
                    <div className="rounded-[1.5rem] bg-white/[0.04] p-6 ring-1 ring-white/[0.08]">{body}</div>
                  )}
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* นักเตะ */}
        <section>
          <Reveal>
            <CsTitle eyebrow="Most Called-up Players" title="นักเตะที่ติดทีมชาติบ่อยที่สุด" />
          </Reveal>
          <div className="mt-6 flex flex-wrap gap-3 text-xs">
            {CS_LEVELS.map((l) => (
              <span key={l} className="inline-flex items-center gap-1.5 text-white/70">
                <span className={`h-2.5 w-2.5 rounded-full ${LV_COLOR[l]}`} />
                {l}
              </span>
            ))}
          </div>
          {/* มือถือ: การ์ดรายคน (ไม่ต้องเลื่อนตารางแนวนอน) */}
          <ol className="mt-6 space-y-2.5 sm:hidden">
            {CS_PLAYER_STATS.map((p) => (
              <li key={p.name} className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.08]">
                <div className="flex items-start gap-3">
                  <span className={`${h} w-7 flex-none text-xl font-semibold leading-none ${p.rank <= 3 ? "text-[#D21F3C]" : "text-white/40"}`}>{p.rank}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug">{p.name}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-white/55">
                      {p.pos} · {p.club}
                    </span>
                  </span>
                  <span className="flex-none text-right">
                    <span className={`${h} block text-2xl font-semibold leading-none`}>{p.total}</span>
                    <span className="text-xs text-white/50">ครั้ง</span>
                  </span>
                </div>
                <span className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-white/10">
                  {CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => (
                    <span key={l} className={LV_COLOR[l]} style={{ width: `${(p.byLevel[l] / p.total) * 100}%` }} />
                  ))}
                </span>
                <span className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm text-white/55">
                  <span>{CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => `${l} ${p.byLevel[l]}`).join(" · ")}</span>
                  <span>
                    {p.first} → {p.last}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <Reveal className="mt-6 hidden overflow-x-auto rounded-[1.5rem] ring-1 ring-white/10 sm:block">
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="bg-white/[0.06] text-left text-xs text-white/60">
                <tr>
                  <th className="px-4 py-3 pl-5 font-medium">อันดับ</th>
                  <th className="px-4 py-3 font-medium">นักเตะ</th>
                  <th className="px-4 py-3 font-medium">แยกตามรุ่น</th>
                  <th className="px-4 py-3 text-right font-medium">รวม</th>
                  <th className="px-4 py-3 pr-5 font-medium">ติดครั้งแรก → ล่าสุด</th>
                </tr>
              </thead>
              <tbody>
                {CS_PLAYER_STATS.map((p) => (
                  <tr key={p.name} className="border-t border-white/[0.07] transition-colors hover:bg-white/[0.04]">
                    <td className={`${h} px-4 py-3 pl-5 text-lg font-semibold ${p.rank <= 3 ? "text-[#D21F3C]" : "text-white/40"}`}>{p.rank}</td>
                    <td className="px-4 py-3">
                      <span className="block font-semibold">{p.name}</span>
                      <span className="block text-xs text-white/50">
                        {p.pos} · {p.club}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex h-3 w-40 overflow-hidden rounded-full bg-white/10" title={CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => `${l} ${p.byLevel[l]}`).join(" / ")}>
                        {CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => (
                          <span key={l} className={LV_COLOR[l]} style={{ width: `${(p.byLevel[l] / p.total) * 100}%` }} />
                        ))}
                      </span>
                      <span className="mt-1 block text-[11px] text-white/45">{CS_LEVELS.filter((l) => p.byLevel[l]).map((l) => `${l} ${p.byLevel[l]}`).join(" · ")}</span>
                    </td>
                    <td className={`${h} px-4 py-3 text-right text-xl font-semibold`}>{p.total}</td>
                    <td className="px-4 py-3 pr-5 text-xs text-white/55">
                      {p.first} → {p.last}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </section>

        {/* สโมสร */}
        <section>
          <Reveal>
            <CsTitle eyebrow="Clubs & Schools" title="สโมสร/โรงเรียนที่ส่งนักเตะมากที่สุด" />
          </Reveal>
          <ol className="mt-10 grid gap-3 lg:grid-cols-2">
            {CS_CLUB_STATS.map((c, i) => (
              <li key={c.club}>
                <Reveal delay={(i % 2) * 50}>
                  <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.07]">
                    <span className={`${h} text-2xl font-semibold ${c.rank <= 3 ? "text-[#D21F3C]" : "text-white/35"}`}>{c.rank}</span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{c.club}</p>
                      <p className="truncate text-xs text-white/50">
                        {c.type} · {c.players} คน · มากสุด {c.top}
                      </p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-linear-to-r from-[#D21F3C] to-[#FF7A45]" style={{ width: `${(c.total / maxClub) * 100}%` }} />
                      </div>
                    </div>
                    <span className={`${h} text-2xl font-semibold`}>{c.total}</span>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <p className="text-xs text-white/45">ข้อมูล ณ {CS_UPDATED} · ไฟล์รายชื่อนักกีฬาทีมชาติไทย ชุดใหญ่–U15 ปี 2025–2026 ของสมาคมฯ</p>
      </div>
    </CsShell>
  );
}
