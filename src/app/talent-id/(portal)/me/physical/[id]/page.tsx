import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import type { Gender } from "@/lib/talent-id/constants";
import { latestValues } from "@/lib/talent-id/physical";
import { PhysicalReport } from "@/components/talent-id/PhysicalReport";
import { TestHeader } from "@/components/talent-id/TestShared";

export const metadata = { title: "สรุปผลทดสอบร่างกาย — Talent ID" };

// หน้าสรุปผลทดสอบร่างกาย 1 ครั้ง (ของตัวเองเท่านั้น)
export default async function MyPhysicalResult({ params }: { params: Promise<{ id: string }> }) {
  const { player } = await requirePlayer();
  const id = Number((await params).id);
  const row = player && Number.isInteger(id) && id < 2 ** 31 ? await prisma.talentPhysicalTest.findFirst({ where: { id, playerId: player.id } }) : null;
  if (!player || !row) notFound();
  const before = await prisma.talentPhysicalTest.findMany({ where: { playerId: player.id, createdAt: { lt: row.createdAt } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <Link href="/talent-id/me/physical" className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink print:hidden">
        <ArrowLeft className="h-4 w-4" /> ทดสอบสมรรถภาพร่างกาย
      </Link>
      <TestHeader p={player} title="สรุปผลทดสอบสมรรถภาพร่างกาย" at={row.createdAt} by={row.recordedBy ? "เจ้าหน้าที่กรอกให้" : "กรอกเอง"} />
      <PhysicalReport values={row} prev={latestValues(before)} gender={player.gender as Gender} />
    </>
  );
}
