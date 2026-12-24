import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireScout } from "@/lib/talent-id/data";
import { scoutRows } from "@/lib/talent-id/scout-rows";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { ScoutBoard } from "@/components/talent-id/ScoutBoard";
import { Card, Empty, PageHead } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// กระดานประเมินของสเกาต์ (เฉพาะอีเวนต์ที่ได้รับมอบหมาย · เห็นเฉพาะผลประเมินของตัวเอง)
export default async function ScoutEvent({ params }: { params: Promise<{ id: string }> }) {
  const { user, scout } = await requireScout();
  const id = Number((await params).id);
  const ev = Number.isInteger(id) ? await prisma.talentEvent.findFirst({ where: { id, scouts: { some: { scoutId: scout.id } } } }) : null;
  if (!ev) notFound();
  const rows = await scoutRows(id, user.id, false);
  return (
    <>
      <Link href="/talent-id/scout" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ของฉัน
      </Link>
      <PageHead title={ev.name} desc={`${GENDERS[ev.gender as "M" | "F"]} ${ev.ageGroup} · ${thDate(ev.eventDate)} · ${sessionLabel(ev.session)} · แตะรูปนักกีฬาเพื่อประเมิน`} />
      {rows.length ? (
        <ScoutBoard rows={rows} />
      ) : (
        <Card>
          <Empty>ยังไม่มีรายชื่อนักกีฬาในอีเวนต์นี้</Empty>
        </Card>
      )}
    </>
  );
}
