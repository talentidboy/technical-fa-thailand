import { CsLineup } from "@/components/changsuek/CsLineup";
import { PitchLines } from "@/components/changsuek/CsTeamArt";
import { CsTeamCard } from "@/components/changsuek/CsTeamCard";
import { CsTeamsFilter } from "@/components/changsuek/CsTeamsFilter";
import { CsShell, h } from "@/components/changsuek/CsUi";
import { faNtUpdated, faTeams } from "@/lib/fa-cms/store";
import { CS_CATS, csCat, lineupOf } from "@/lib/changsuek-media";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({ title: "เลือกทีมชาติ — ฟุตบอลทีมชาติไทย", description: "เลือกดูทีมชาติไทยทุกชุด ฟุตบอลชาย ฟุตบอลหญิง ฟุตซอล และฟุตบอลชายหาด: รายชื่อนักเตะ ทีมงาน โปรแกรมและผลการแข่งขัน", path: "/thailand-national-football-team/teams", image: "/changsuek/crest.webp" });
export const revalidate = 3600;

// หน้าเลือกทีม (เมนู "ทีมชาติ"): บนสุดแถวนักเตะชุดใหญ่ (ภาพไดคัด) บนกราฟิกสนาม · เลือกประเภท · การ์ดทีมทุกชุด (ไม่มีโมชันตกแต่ง)
export default async function TeamsPage() {
  const [CS_TEAMS, CS_UPDATED] = await Promise.all([faTeams(), faNtUpdated()]);
  const today = new Date().toISOString().slice(0, 10);
  const lineup = lineupOf(CS_TEAMS.find((t) => t.key === "men")!);
  const items = CS_TEAMS.map((t) => ({ key: t.slug, cat: csCat(t), senior: t.key === "men" || t.key === "women", node: <CsTeamCard t={t} today={today} /> }));
  return (
    <CsShell>
      <div className="relative isolate">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[46rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
          <span className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_0%,#173766_0%,#050E1A_75%)]" />
          <PitchLines className="absolute inset-x-0 bottom-0 h-[85%] w-full text-white/[0.13] [transform:perspective(900px)_rotateX(52deg)_scale(1.25)]" />
        </div>

        {lineup.length >= 5 && (
          <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 sm:pt-28">
            <CsLineup players={lineup} href="/thailand-national-football-team/men" priority />
          </div>
        )}

        <header className={`mx-auto max-w-7xl px-4 text-center sm:px-6 ${lineup.length >= 5 ? "pt-4" : "pt-28"}`}>
          <p className={`${h} text-sm font-semibold uppercase tracking-[0.3em] text-[#CDBB7E]`}>Select your team</p>
          <h1 className={`${h} mt-3 text-4xl font-semibold leading-snug sm:text-6xl`}>เลือกทีมชาติ</h1>
          <p className="mx-auto mt-3 max-w-xl leading-relaxed text-white/65">ทีมชาติไทยทั้งหมด {CS_TEAMS.length} ชุด — เลือกประเภท แล้วแตะการ์ดของทีมที่ต้องการ</p>
        </header>

        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
          <CsTeamsFilter cats={CS_CATS.map((c) => ({ key: c.key, label: c.label }))} items={items} />
        </div>
      </div>

      <p className="mx-auto mt-16 max-w-7xl px-4 text-xs leading-relaxed text-white/45 sm:px-6">ข้อมูล ณ {CS_UPDATED} · ภาพจากข่าวทางการของสมาคมฯ · ชุดที่ยังไม่มีภาพทีมแสดงเป็นกราฟิกสนาม</p>
    </CsShell>
  );
}
