import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { playerStatus, resultVisible } from "@/lib/talent-id/constants";
import { Dossier } from "@/components/talent-id/Dossier";
import { Empty, PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "โปรไฟล์และ Player ID — Talent ID" };

// โปรไฟล์นักกีฬา (MY PLAYER PROFILE): แฟ้มนักกีฬาแบบ Dossier + ประวัติอีเวนต์ + QR ประจำตัว
// ผลประเมินของสเกาต์ไม่ถูกดึงมาเลย (ช่องสเตตัสแสดงเป็นข้อมูลภายใน) · ทีม/เบอร์แสดงตามกติกาการประกาศผล
export default async function MyProfile() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  const entries = await prisma.talentEntry.findMany({
    where: { playerId: player.id },
    select: {
      id: true,
      status: true,
      source: true,
      bib: true,
      team: true,
      shirtNo: true,
      checkedInAt: true,
      event: { select: { id: true, code: true, name: true, kind: true, ageGroup: true, eventDate: true, status: true, regMode: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const visible = entries.flatMap((e) => {
    const status = playerStatus(e, e.event);
    if (!status) return [];
    const shown = resultVisible(e.event);
    return [{ ...e, status, bib: shown ? e.bib : null, team: shown ? e.team : null, shirtNo: shown ? e.shirtNo : null }];
  });

  return (
    <>
      <PageHead
        title="โปรไฟล์นักกีฬา"
        desc="ข้อมูลส่วนตัวและ QR Code ประจำตัวของคุณ"
        action={
          <Link href="/talent-id/me/edit" className={T.btn}>
            แก้ไขข้อมูล
          </Link>
        }
      />
      <Dossier p={player} entries={visible} mode="player" editHref="/talent-id/me/edit" />
    </>
  );
}
