import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import type { Gender } from "@/lib/talent-id/constants";
import { analyzePhysical, latestValues } from "@/lib/talent-id/physical";
import { PhysicalForm } from "@/components/talent-id/PhysicalForm";
import { TestHistory } from "@/components/talent-id/TestShared";
import { Empty, PageHead } from "@/components/talent-id/TidUi";

export const metadata = { title: "ทดสอบสมรรถภาพร่างกาย — Talent ID" };

export default async function MyPhysical() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  const rows = await prisma.talentPhysicalTest.findMany({ where: { playerId: player.id }, orderBy: { createdAt: "desc" } });
  const gender = player.gender as Gender;
  return (
    <>
      <PageHead title="ทดสอบสมรรถภาพร่างกาย" desc="ใส่น้ำหนัก ส่วนสูง และผลเทสของคุณ ระบบบอกว่าอยู่ระดับไหนและควรฝึกอะไรต่อ" />
      <PhysicalForm gender={gender} weight={player.weightKg} height={player.heightCm} prev={latestValues(rows)} done="/talent-id/me/physical" />
      <TestHistory
        rows={rows.map((r) => {
          const a = analyzePhysical(r, gender);
          return {
            id: r.id,
            href: `/talent-id/me/physical/${r.id}`,
            at: r.createdAt,
            note: `${a.done} รายการ · BMI ${a.bmi.toFixed(2)} · ${r.recordedBy ? "เจ้าหน้าที่กรอกให้" : "กรอกเอง"}`,
            score: `ค่าพลัง ${a.score ?? "–"}`,
            remove: r.recordedBy ? undefined : "mine",
          };
        })}
      />
    </>
  );
}
