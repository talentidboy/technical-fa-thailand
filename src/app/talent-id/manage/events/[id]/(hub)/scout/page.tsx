import { requireArea } from "@/lib/auth";
import { hubEvent } from "@/lib/talent-id/event-hub";
import { scoutRows } from "@/lib/talent-id/scout-rows";
import { ScoutBoard } from "@/components/talent-id/ScoutBoard";
import { Card, Empty } from "@/components/talent-id/TidUi";

// ประเมินนักกีฬา (ข้อมูลลับ): ใช้ใบเดียวกับสเกาต์ · เจ้าหน้าที่เห็นสรุปของสเกาต์ทุกคนใต้การ์ดด้วย
export default async function ScoutPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea("talent");
  const ev = await hubEvent((await params).id);
  const rows = await scoutRows(ev.id, user.id, true);
  return (
    <>
      <p className="mb-5 text-sm text-tid-muted">แตะรูปนักกีฬาเพื่อประเมิน · ผลประเมินเป็นความลับ นักกีฬาไม่เห็น</p>
      {rows.length ? (
        <ScoutBoard key={ev.id} rows={rows} />
      ) : (
        <Card>
          <Empty>ยังไม่มีรายชื่อในอีเวนต์นี้</Empty>
        </Card>
      )}
    </>
  );
}
