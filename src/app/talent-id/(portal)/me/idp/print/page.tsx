import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { IdpReport } from "@/components/talent-id/IdpReport";
import { PrintButton } from "@/components/talent-id/ClientBits";
import { Empty } from "@/components/talent-id/TidUi";
import { currentSeason, isIdpStatus, playerProgress, type IdpData } from "@/lib/talent-id/idp";

type SP = Promise<{ season?: string }>;

async function load(searchParams: SP) {
  const { player } = await requirePlayer();
  const s = Number((await searchParams).season);
  const season = Number.isInteger(s) && s > 2000 && s < 2100 ? s : currentSeason();
  const idp = player ? await prisma.talentIdp.findUnique({ where: { playerId_season: { playerId: player.id, season } } }) : null;
  return { player, season, idp };
}

export async function generateMetadata({ searchParams }: { searchParams: SP }) {
  const { player, season } = await load(searchParams);
  return { title: player ? `IDP ${season} ${player.code} ${player.firstName} ${player.lastName}` : "IDP — Talent ID" };
}

// IDP ของนักกีฬาเอง สำหรับพิมพ์ / บันทึกเป็น PDF (ไม่มีระดับและความเห็นของโค้ช · แผนพัฒนาแสดงเมื่อโค้ชตรวจแล้ว)
export default async function MyIdpPrint({ searchParams }: { searchParams: SP }) {
  const { player, season, idp } = await load(searchParams);
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬา</Empty>;
  const data = (idp?.data ?? {}) as IdpData;

  return (
    <div className="print:m-0">
      <style>{"@page { size: A4; margin: 11mm 12mm; }"}</style>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/talent-id/me/idp" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink">
          <ArrowLeft className="h-4 w-4" /> IDP ของฉัน
        </Link>
        {idp && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-tid-muted">กดปุ่มแล้วเลือกปลายทาง &quot;บันทึกเป็น PDF&quot;</p>
            <PrintButton label="พิมพ์ / บันทึกเป็น PDF" className="inline-flex min-h-10 items-center gap-2 rounded-[9px] bg-tid-gold px-4 text-sm font-extrabold text-tid-on-gold hover:bg-tid-gold-hover" />
          </div>
        )}
      </div>
      {idp ? (
        <div className="overflow-x-auto print:overflow-visible">
          <div className="mx-auto w-full min-w-[640px] max-w-[210mm] rounded-sm bg-white p-[12mm] shadow-xl print:min-w-0 print:p-0 print:shadow-none">
            <IdpReport row={{ player, idp: { ...idp, status: isIdpStatus(idp.status) ? idp.status : "DRAFT", data }, progress: playerProgress(data) }} season={season} audience="player" />
          </div>
        </div>
      ) : (
        <Empty>ยังไม่มี IDP ปี {season}</Empty>
      )}
    </div>
  );
}
