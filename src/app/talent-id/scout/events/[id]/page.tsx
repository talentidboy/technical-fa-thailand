import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireScout } from "@/lib/talent-id/data";
import { ON_LIST, GENDERS, bibText, fullName, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { ScoutBoard, type ScoutRow } from "@/components/talent-id/ScoutBoard";
import { Callout, Card, Empty, PageHead, Pill } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// กระดานประเมินของสเกาต์ (เฉพาะอีเวนต์ที่ได้รับมอบหมาย · เห็นเฉพาะผลประเมินของตัวเอง)
export default async function ScoutEvent({ params }: { params: Promise<{ id: string }> }) {
  const { user, scout } = await requireScout();
  const id = Number((await params).id);
  const ev = Number.isInteger(id) ? await prisma.talentEvent.findFirst({ where: { id, scouts: { some: { scoutId: scout.id } } } }) : null;
  if (!ev) notFound();
  const entries = await prisma.talentEntry.findMany({
    where: { eventId: id, status: { in: [...ON_LIST] } },
    include: { player: { omit: { extra: true } }, evaluations: { where: { scoutId: user.id } } },
    orderBy: [{ bib: "asc" }, { id: "asc" }],
  });
  const rows: ScoutRow[] = entries.map((e) => {
    const mine = e.evaluations[0];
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
      scouts: 0,
      avg: null,
      watchers: 0,
    };
  });
  return (
    <>
      <Link href="/talent-id/scout" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ของฉัน
      </Link>
      <PageHead
        title={ev.name}
        desc={`${kindLabel(ev.kind)} · ${GENDERS[ev.gender as "M" | "F"]} ${ev.ageGroup} · ${thDate(ev.eventDate)} · ${sessionLabel(ev.session)}`}
        action={<Pill tone="red">ข้อมูลลับ</Pill>}
      />
      <Callout className="mb-[15px]">
        คะแนนและหมายเหตุเป็นข้อมูลภายใน ไม่แสดงใน Player Portal · ค้นด้วยเลข 3 หลักที่จดจากสนาม แล้วกดเกรด A–D หรือติดดาวน่าจับตามอง (บันทึกอัตโนมัติ) · กดชื่อเพื่อจดบันทึกและให้ค่าสเตตัส 1–20
      </Callout>
      <Card>{rows.length ? <ScoutBoard rows={rows} teams={Math.max(ev.teamCount, ...entries.map((e) => e.team ?? 0))} /> : <Empty>ยังไม่มีรายชื่อผู้มีสิทธิ์ในอีเวนต์นี้</Empty>}</Card>
    </>
  );
}
