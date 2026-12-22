// อ่านผ่านตัวเก็บผลซ้ำ (30 วินาที) — รับคนดูพร้อมกันได้มาก · แอดมินบันทึกผลแล้วข้อมูลใหม่ขึ้นทันที (updateTag "g15")
import { g15Db as prisma } from "@/lib/cached-db";
import { getCurrentUser } from "@/lib/auth";
import { REGION_ORDER } from "@/lib/g15/region";
import { parseStage, NATIONAL_ROUNDS, needsLiveSync, matchdayMap } from "@/lib/g15/stage";
import { LiveSync } from "@/components/g15/LiveSync";
import { G15Chrome } from "@/components/g15/G15Chrome";
import { HeroArt } from "@/components/g15/HeroArt";
import { StageSwitcher } from "@/components/g15/StageSwitcher";
import { PublicMatchesBoard } from "@/components/g15/PublicMatchesBoard";
import { Reveal } from "@/components/g15/Reveal";
import { Calendar } from "lucide-react";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "โปรแกรมและผลการแข่งขัน — G15 Women's Football Series", description: "โปรแกรมการแข่งขันและผลการแข่งขันทุกนัดของ G15 Women's Football Series 2026", path: "/g15-womens-series/matches" });

export default async function G15MatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const stage = parseStage((await searchParams).stage);

  const [user, matches] = await Promise.all([
    getCurrentUser(),
    prisma.g15Match.findMany({
      where: { stage },
      orderBy: [{ matchDate: "asc" }, { createdAt: "asc" }],
      include: {
        homeTeam: true,
        awayTeam: true,
        goals: { orderBy: [{ minute: "asc" }, { id: "asc" }] },
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <G15Chrome user={user && { role: user.role, permissions: user.permissions }} stage={stage} />
      <LiveSync active={matches.some((m) => needsLiveSync(m))} stage={stage} />

      {/* ฮีโร่ไล่สีชุดเดียวกับหน้าอื่นๆ ของ G15 — เนื้อหาหลักลอยทับขอบล่างให้ภาษาภาพเป็นชุดเดียวกันทั้งเว็บ */}
      <section className="relative isolate overflow-hidden bg-linear-to-br from-g15-950 via-g15-800 to-g15-600 pb-20 pt-8 sm:pb-24">
        <div className="absolute inset-x-0 top-0 h-1.5 animate-shimmer-slide bg-linear-to-r from-amber-600 via-amber-200 via-50% to-amber-600 bg-size-[200%_100%]" />
        <HeroArt />
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-g15-200">
            <Calendar className="h-3.5 w-3.5" />
            Matches &amp; Results
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            ตารางการแข่งขันและผลการแข่งขัน <span className="text-base font-normal text-g15-200">/ Matches &amp; Results</span>
          </h1>
          <StageSwitcher stage={stage} basePath="/g15-womens-series/matches" />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pb-20">
        <Reveal>
          <div className="relative z-10 -mt-10 sm:-mt-14">
            {/* key ตามรอบ — สลับรอบแล้วให้บอร์ดเลือกวันเริ่มต้นใหม่ ไม่ค้างวันที่ของอีกรอบ */}
            <PublicMatchesBoard
              key={stage}
              matches={(() => {
                const md = matchdayMap(matches);
                return matches.map((m) => ({ ...m, matchNo: md.get(m.id) ?? null }));
              })()}
              regionOrder={stage === "NATIONAL" ? NATIONAL_ROUNDS : REGION_ORDER}
            />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
