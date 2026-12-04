import { connection } from "next/server";
import { CategoryPills, MatchList } from "@/components/match-center/MatchList";
import { faMeta } from "@/lib/fa-home";
import { getMatches } from "@/lib/match-center";
import { thDay, thTime } from "@/lib/match-center/thai";
import { toCard } from "@/lib/match-center/view";

export const metadata = faMeta({ title: "ผลการแข่งขันทีมชาติไทย — ช้างศึก", description: "ผลการแข่งขัน โปรแกรม และสถิติรายนัดของฟุตบอลทีมชาติไทย ชายและหญิง", path: "/chang-suek/match-center", image: "/changsuek/crest.webp" });

// ผล/โปรแกรมจาก API-Football (อัปเดตวันละครั้ง) · ?c=women = ทีมหญิง
export default async function MatchCenterPage({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  await connection(); // อ่านฐานข้อมูลตอนมีคนเปิดหน้าจริง ไม่ใช่ตอน build
  const category = (await searchParams).c === "women" ? "women" : "men";
  const rows = (await getMatches()).filter((r) => r.category === category);
  const cards = rows.map((r) => toCard(r));
  const updated = rows.reduce((max, r) => (r.updatedAt > max ? r.updatedAt : max), "");
  return (
    <div className="-mb-24 min-h-svh bg-[#121212] px-4 pb-24 pt-28 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-center text-2xl font-semibold leading-relaxed sm:text-3xl">ผลการแข่งขันทีมชาติไทย</h1>
        <div className="mt-6">
          <CategoryPills active={category} />
        </div>
        <div className="mt-10 space-y-12">
          {/* รายการเรียงจากใหม่ไปเก่า → โปรแกรมกลับลำดับให้นัดใกล้สุดอยู่บน */}
          <MatchList title="โปรแกรมถัดไป" matches={cards.filter((m) => m.upcoming).reverse()} />
          <MatchList title="ผลการแข่งขัน" matches={cards.filter((m) => !m.upcoming)} />
          {!cards.length && <p className="rounded-2xl bg-[#1E1E1E] p-8 text-center text-sm text-white/60">ยังไม่มีข้อมูลการแข่งขัน ระบบจะดึงข้อมูลอัตโนมัติวันละ 1 ครั้ง</p>}
        </div>
        <p className="mt-12 text-center text-xs text-white/45">
          ข้อมูลจาก API-Football · อัปเดตวันละ 1 ครั้ง{updated ? ` · ล่าสุด ${thDay(updated)} ${thTime(updated)}` : ""}
        </p>
      </div>
    </div>
  );
}
