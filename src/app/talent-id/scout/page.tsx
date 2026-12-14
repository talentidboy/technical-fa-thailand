import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireScout } from "@/lib/talent-id/data";
import { ON_LIST, GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Card, Empty, EventStatusPill, PageHead, Pill, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// อีเวนต์ที่สเกาต์คนนี้ได้รับมอบหมาย (เจ้าหน้าที่เลือกให้)
export default async function ScoutHome() {
  const { user, scout } = await requireScout();
  const events = await prisma.talentEvent.findMany({
    where: { scouts: { some: { scoutId: scout.id } } },
    orderBy: [{ eventDate: "desc" }, { id: "desc" }],
    include: { entries: { where: { status: { in: [...ON_LIST] } }, select: { id: true, evaluations: { where: { scoutId: user.id }, select: { id: true } } } } },
  });
  return (
    <>
      <PageHead title="อีเวนต์ที่ต้องประเมิน" desc="เลือกอีเวนต์เพื่อเปิดกระดานประเมิน · ผลประเมินเป็นข้อมูลภายใน ไม่แสดงในหน้าของนักกีฬา" action={<Pill tone="red">ข้อมูลลับ</Pill>} />
      {events.length ? (
        <div className="grid gap-[13px] md:grid-cols-2">
          {events.map((e) => {
            const done = e.entries.filter((x) => x.evaluations.length).length;
            return (
              <Link key={e.id} href={`/talent-id/scout/events/${e.id}`} className={`${T.card} group block p-[17px] transition-colors hover:border-tid-gold-line`}>
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <b className="block truncate group-hover:text-tid-gold-ink">{e.name}</b>
                    <span className="block text-xs text-tid-muted">
                      {kindLabel(e.kind)} · {GENDERS[e.gender as "M" | "F"]} {e.ageGroup} · {thDate(e.eventDate)} · {sessionLabel(e.session)}
                    </span>
                  </span>
                  <EventStatusPill status={e.status} />
                </span>
                <span className="mt-3 flex items-end justify-between gap-3">
                  <span className="text-xs text-tid-muted">ประเมินแล้ว</span>
                  <span className={`${tf} text-[29px] font-bold leading-none`}>
                    <span className="text-tid-gold-ink">{done}</span>
                    <span className="text-base text-tid-muted"> / {e.entries.length}</span>
                  </span>
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-tid-raised">
                  <span className="block h-full rounded-full bg-tid-gold" style={{ width: `${e.entries.length ? (done / e.entries.length) * 100 : 0}%` }} />
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <Card>
          <Empty>ยังไม่ได้รับมอบหมายอีเวนต์ — ติดต่อเจ้าหน้าที่ Talent ID</Empty>
        </Card>
      )}
    </>
  );
}
