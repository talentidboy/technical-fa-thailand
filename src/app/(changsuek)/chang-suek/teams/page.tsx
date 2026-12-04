import { CrestRings, Embers, Floodlights, Marquee, PitchLines } from "@/components/changsuek/CsArt";
import { TeamsFilter } from "@/components/changsuek/CsFx";
import { CsTeamCard } from "@/components/changsuek/CsTeamCard";
import { CsShell, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { CS_TEAMS, CS_UPDATED } from "@/lib/changsuek";
import { CS_CATS, csCat } from "@/lib/changsuek-media";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({ title: "เลือกทีมชาติ — ช้างศึก", description: "เลือกดูทีมชาติไทยทุกชุด ฟุตบอลชาย ฟุตบอลหญิง ฟุตซอล และฟุตบอลชายหาด: รายชื่อนักเตะ ทีมงาน โปรแกรมและผลการแข่งขัน", path: "/chang-suek/teams", image: "/changsuek/crest.webp" });
export const revalidate = 3600;

// หน้าเลือกทีม (เมนู "ทีมชาติ"): หัวหน้ากราฟิกสนาม · เลือกประเภท · การ์ดทีมทุกชุด
export default function TeamsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const items = CS_TEAMS.map((t) => ({ key: t.slug, cat: csCat(t), senior: t.key === "men" || t.key === "women", node: <CsTeamCard t={t} today={today} /> }));
  return (
    <CsShell>
      <div className="relative isolate">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[46rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
          <span className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_0%,#173766_0%,#050E1A_75%)]" />
          <PitchLines className="absolute inset-x-0 bottom-0 h-[85%] w-full text-white/[0.13] [transform:perspective(900px)_rotateX(52deg)_scale(1.25)]" />
          <Floodlights />
          <Embers count={22} />
        </div>

        <header className="mx-auto max-w-7xl px-4 pt-24 text-center sm:px-6">
          <CrestRings className="mx-auto w-24" />
          <p className={`${h} ${fx.unmask} mt-3 text-sm font-semibold uppercase tracking-[0.3em]`}>
            <span className={fx.gold}>Select your team</span>
          </p>
          <h1 className={`${h} ${fx.unmask} mt-2 text-4xl font-semibold leading-snug sm:text-5xl`} style={{ animationDelay: "90ms" }}>
            เลือกทีมชาติ
          </h1>
          <p className={`${fx.rise} mx-auto mt-2 max-w-xl text-white/65`} style={{ animationDelay: "220ms" }}>
            ทีมชาติไทยทั้งหมด {CS_TEAMS.length} ชุด — เลือกประเภท แล้วแตะการ์ดของทีมที่ต้องการ
          </p>
        </header>

        <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6">
          <TeamsFilter cats={CS_CATS.map((c) => ({ key: c.key, label: c.label }))} items={items} />
        </div>
      </div>

      <Marquee className="mt-24 -rotate-1" words={["CHANGSUEK", "WAR ELEPHANTS", "THAILAND NATIONAL TEAMS", "SINCE 1916"]} />

      <p className="mx-auto mt-16 max-w-7xl px-4 text-xs leading-relaxed text-white/45 sm:px-6">ข้อมูล ณ {CS_UPDATED} · ภาพจากข่าวทางการของสมาคมฯ · ชุดที่ยังไม่มีภาพทีมแสดงเป็นกราฟิกสนาม</p>
    </CsShell>
  );
}
