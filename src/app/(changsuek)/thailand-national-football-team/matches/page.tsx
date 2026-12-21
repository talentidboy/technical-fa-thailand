import { Reveal } from "@/components/g15/Reveal";
import { MatchesBrowser } from "@/components/changsuek/CsBrowse";
import { CsPageHead } from "@/components/changsuek/CsPageHead";
import { CountUp } from "@/components/changsuek/CsMotion";
import { CsShell, MatchCard, h, nextOf, resultsOf } from "@/components/changsuek/CsUi";
import { faNtUpdated, faTeams } from "@/lib/fa-cms/store";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({ title: "โปรแกรมและผลการแข่งขัน — ฟุตบอลทีมชาติไทย", description: "โปรแกรมและผลการแข่งขันของทีมชาติไทยทุกชุด ชาย หญิง เยาวชน ฟุตซอล", path: "/thailand-national-football-team/matches", image: "/changsuek/crest.webp" });
export const revalidate = 3600;

// โปรแกรม-ผล ทุกทีม: นัดถัดไปของชุดใหญ่ · ตัวเลขรวม · ตัวเลือกดู (ผล/โปรแกรม · กรองทีม · แบ่งตามเดือน)
export default async function MatchesPage() {
  const [CS_TEAMS, CS_UPDATED] = await Promise.all([faTeams(), faNtUpdated()]);
  const today = new Date().toISOString().slice(0, 10);
  const items = CS_TEAMS.flatMap((t) => t.fixtures.map((f) => ({ slug: t.slug, team: t.short, f })));
  const played = items.filter((it) => it.f.result);
  const men = CS_TEAMS.find((t) => t.key === "men")!;
  const next = nextOf(men, today)[0];
  const last = resultsOf(men)[0];
  return (
    <CsShell>
      <CsPageHead crumb="โปรแกรม-ผล" eyebrow="Fixtures & Results" title="โปรแกรม-ผล" sub="ตารางและผลการแข่งขันของทีมชาติไทยทุกชุด ปี 2569 — เลือกดูทีละทีม หรือดูรวมทุกทีม">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { k: "นัดที่แข่งแล้ว", v: played.length, c: "" },
            { k: "ชนะ", v: played.filter((it) => it.f.result === "W").length, c: "text-emerald-400" },
            { k: "เสมอ", v: played.filter((it) => it.f.result === "D").length, c: "text-slate-300" },
            { k: "แพ้", v: played.filter((it) => it.f.result === "L").length, c: "text-[#FF4D63]" },
          ].map((s, i) => (
            <Reveal key={s.k} delay={i * 60}>
              <div className="flex flex-col-reverse rounded-[1.5rem] bg-white/[0.05] p-5 ring-1 ring-white/10">
                <dt className="mt-1 text-xs text-white/55">{s.k}</dt>
                <dd className={`${h} text-5xl font-semibold leading-none ${s.c}`}>
                  <CountUp to={s.v} />
                </dd>
              </div>
            </Reveal>
          ))}
        </dl>
      </CsPageHead>
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6">
        {(next || last) && (
          <div className="grid gap-4 lg:grid-cols-2">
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
          </div>
        )}
        <MatchesBrowser items={items} today={today} />
        <p className="text-xs text-white/45">ข้อมูล ณ {CS_UPDATED} · อ้างอิง Wikipedia และข่าวทางการของสมาคมฯ</p>
      </div>
    </CsShell>
  );
}
