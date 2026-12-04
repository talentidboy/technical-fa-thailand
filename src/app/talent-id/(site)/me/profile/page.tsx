import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { Dossier } from "@/components/talent-id/Dossier";
import { playerStatus, resultVisible } from "@/lib/talent-id/constants";

export const metadata = { title: "แฟ้มนักกีฬา — Talent ID" };

// แฟ้มนักกีฬาของตัวเอง + QR ประจำตัว (ไม่มีข้อมูลประเมินของสเกาต์)
export default async function MyDossier() {
  const { player } = await requirePlayer();
  if (!player) return null;
  const all = await prisma.talentEntry.findMany({ where: { playerId: player.id }, include: { event: true }, orderBy: { createdAt: "desc" } });
  const entries = all.flatMap((e) => {
    const status = playerStatus(e, e.event);
    const shown = resultVisible(e.event);
    return status ? [{ ...e, status, team: shown ? e.team : null, shirtNo: shown ? e.shirtNo : null, bib: shown ? e.bib : null }] : [];
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link href="/talent-id/me" className="mb-5 inline-flex items-center gap-1.5 text-sm text-[#9aa2a7] transition-colors hover:text-white">
        <ArrowLeft className="h-4 w-4" /> หน้าของฉัน
      </Link>
      <Dossier p={player} entries={entries} />
    </div>
  );
}
