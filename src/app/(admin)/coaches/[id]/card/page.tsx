import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { parseId } from "@/lib/route-id";
import { notFound } from "next/navigation";
import { getCoachCardData } from "@/lib/coach/card-data";
import { getOrigin } from "@/lib/origin";
import { CoachCard } from "@/components/coach/CoachCard";
import { ArrowLeft } from "lucide-react";

export default async function CoachCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireArea("coach");
  const { id } = await params;
  const origin = await getOrigin();
  const data = await getCoachCardData(parseId(id) ?? 0, origin);

  if (!data) notFound();
  const { coach, card } = data;

  return (
    <div className="space-y-6">
      <Link
        href={`/coaches/${coach.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-adm-soft hover:text-adm-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้าโปรไฟล์
      </Link>

      <CoachCard {...card} />
    </div>
  );
}
