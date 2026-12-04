import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { listHref } from "@/components/match-center/MatchList";
import { MatchHeader } from "@/components/match-center/MatchHeader";
import { MatchTabs } from "@/components/match-center/MatchTabs";
import { getMatch } from "@/lib/match-center";
import { toDetail } from "@/lib/match-center/view";
import { parseId } from "@/lib/route-id";

type Props = { params: Promise<{ fixtureId: string }> };

async function load(params: Props["params"]) {
  const id = parseId((await params).fixtureId);
  return id ? getMatch(id) : null;
}

export async function generateMetadata({ params }: Props) {
  await connection();
  const found = await load(params);
  return { title: found ? `${found.row.homeTeamName} พบ ${found.row.awayTeamName} — ช้างศึก` : "ไม่พบการแข่งขัน" };
}

export default async function MatchDetailPage({ params }: Props) {
  await connection();
  const found = await load(params);
  if (!found) notFound();
  const view = toDetail(found.row, found.detail);
  return (
    <div className="-mb-24 min-h-svh bg-[#121212] px-4 pb-24 pt-24 text-white sm:px-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <Link href={listHref(found.row.category)} className="inline-flex min-h-11 items-center gap-2 text-sm text-white/65 hover:text-white">
          <ArrowLeft aria-hidden className="h-4 w-4" /> ผลการแข่งขันทั้งหมด
        </Link>
        <MatchHeader view={view} />
        <MatchTabs view={view} />
      </div>
    </div>
  );
}
