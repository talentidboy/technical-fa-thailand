import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { averageGrade } from "@/lib/talent-id/data";
import { ON_LIST, bibText, fullName } from "@/lib/talent-id/constants";
import { ScoutBoard, type ScoutRow } from "@/components/talent-id/ScoutBoard";
import { EventBar, NoEvent, workspaceEvent } from "@/components/talent-id/Workspace";
import { Callout, Card, Empty, PageHead, Pill } from "@/components/talent-id/TidUi";

// ประเมินนักกีฬา (SCOUT ONLY · PRIVATE DATA): เกรด A–D · ดาวน่าจับตามอง · บันทึก · ค่าสเตตัส 1–20 — ข้อมูลลับ ไม่แสดงในหน้าของนักกีฬา
export default async function ScoutPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const user = await requireStaff();
  const { ev, options } = await workspaceEvent((await searchParams).event);
  const head = <PageHead eyebrow="SCOUT ONLY · PRIVATE DATA" title="ประเมินนักกีฬา" desc="คะแนนและหมายเหตุส่วนนี้เป็นข้อมูลภายใน ไม่แสดงใน Player Portal" action={<Pill tone="red">ข้อมูลลับ</Pill>} />;
  const note = <Callout className="mb-[15px]">ผลประเมินแยกจากโปรไฟล์นักกีฬา และระบบตรวจสิทธิ์ฝั่งเซิร์ฟเวอร์ — บัญชีนักกีฬาเปิดข้อมูลส่วนนี้ไม่ได้ · สเกาต์เห็นและประเมินได้เฉพาะอีเวนต์ที่ได้รับมอบหมาย</Callout>;
  if (!ev)
    return (
      <>
        {head}
        {note}
        <NoEvent />
      </>
    );

  const entries = await prisma.talentEntry.findMany({
    where: { eventId: ev.id, status: { in: ON_LIST } },
    include: { player: true, evaluations: true },
    orderBy: [{ bib: "asc" }, { id: "asc" }],
  });
  const rows: ScoutRow[] = entries.map((e) => {
    const mine = e.evaluations.find((x) => x.scoutId === user.id);
    return {
      entryId: e.id,
      bib: e.bib ? bibText(e.bib) : null,
      team: e.team,
      name: fullName(e.player),
      code: e.player.code,
      position: e.dayPosition ?? e.player.position,
      birthYear: e.player.birthYear,
      club: e.player.club,
      checkedIn: !!e.checkedInAt,
      mine: { grade: mine?.grade ?? null, watch: mine?.watch ?? false, note: mine?.note ?? null, attributes: (mine?.attributes as Record<string, number> | null) ?? null },
      scouts: e.evaluations.length,
      avg: averageGrade(e.evaluations.map((x) => x.grade)),
      watchers: e.evaluations.filter((x) => x.watch).length,
    };
  });

  return (
    <>
      {head}
      {note}
      <EventBar ev={ev} options={options} />
      <Card>{rows.length ? <ScoutBoard key={ev.id} rows={rows} teams={Math.max(ev.teamCount, ...entries.map((e) => e.team ?? 0))} /> : <Empty>ไม่มีรายชื่อในอีเวนต์นี้</Empty>}</Card>
    </>
  );
}
