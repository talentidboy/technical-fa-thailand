import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { validAnswers } from "@/lib/talent-id/mental";
import { MentalReport } from "@/components/talent-id/MentalReport";
import { TestHeader } from "@/components/talent-id/TestShared";

export const metadata = { title: "ผลแบบทดสอบความกดดัน — Talent ID" };

export default async function MyMentalResult({ params }: { params: Promise<{ id: string }> }) {
  const { player } = await requirePlayer();
  const id = Number((await params).id);
  const row = player && Number.isInteger(id) && id < 2 ** 31 ? await prisma.talentMentalTest.findFirst({ where: { id, playerId: player.id } }) : null;
  if (!player || !row || !validAnswers(row.answers)) notFound();
  return (
    <>
      <Link href="/talent-id/me/mental" className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink print:hidden">
        <ArrowLeft className="h-4 w-4" /> แบบทดสอบความกดดัน
      </Link>
      <TestHeader p={player} title="ผลแบบทดสอบความกดดัน" at={row.createdAt} />
      <MentalReport answers={row.answers} />
    </>
  );
}
