import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { OVERALL, analyzeMental, validAnswers } from "@/lib/talent-id/mental";
import { MentalQuiz } from "@/components/talent-id/MentalQuiz";
import { TestHistory } from "@/components/talent-id/TestShared";
import { Empty, PageHead } from "@/components/talent-id/TidUi";

export const metadata = { title: "แบบทดสอบความกดดัน — Talent ID" };

export default async function MyMental() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  const rows = await prisma.talentMentalTest.findMany({ where: { playerId: player.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHead title="แบบทดสอบความกดดัน" desc="ดูว่าคุณรับมือกับความกดดันได้แค่ไหน จุดไหนแข็งแรง และควรฝึกใจเรื่องอะไร" />
      <MentalQuiz />
      <TestHistory
        rows={rows.flatMap((r) => {
          if (!validAnswers(r.answers)) return [];
          const a = analyzeMental(r.answers);
          return [{ id: r.id, href: `/talent-id/me/mental/${r.id}`, at: r.createdAt, note: OVERALL[a.level].title, score: `เปอร์เซ็นไทล์ ${a.percentile}` }];
        })}
      />
    </>
  );
}
