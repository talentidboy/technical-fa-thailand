import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireScout } from "@/lib/talent-id/data";
import { ACTIVE_ENTRY, GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Empty, EventStatusPill, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// อีเวนต์ที่สเกาต์คนนี้ได้รับมอบหมาย (เจ้าหน้าที่เลือกให้)
export default async function ScoutHome() {
  const { user, scout } = await requireScout();
  const events = await prisma.talentEvent.findMany({
    where: { scouts: { some: { scoutId: scout.id } } },
    orderBy: [{ eventDate: "desc" }, { id: "desc" }],
    include: { entries: { where: { status: { in: [...ACTIVE_ENTRY] } }, select: { id: true, evaluations: { where: { scoutId: user.id }, select: { id: true } } } } },
  });
  return (
    <>
      <p className={`${tf} text-[11px] font-bold tracking-[0.2em] text-[#f2c62e]`}>SCOUT · {scout.name}</p>
      <h1 className={`${tf} mt-1 text-3xl font-bold`}>อีเวนต์ที่ต้องประเมิน</h1>
      {events.length ? (
        <ul className="mt-6 space-y-3">
          {events.map((e) => {
            const done = e.entries.filter((x) => x.evaluations.length).length;
            return (
              <li key={e.id}>
                <Link href={`/talent-id/scout/events/${e.id}`} className={`${T.card} flex flex-wrap items-center justify-between gap-3 p-5 transition-colors hover:border-[#6b5a1e]`}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{e.name}</span>
                    <span className={`block text-xs ${T.muted}`}>
                      {kindLabel(e.kind)} · {GENDERS[e.gender as "M" | "F"]} {e.ageGroup} · {thDate(e.eventDate)} · {sessionLabel(e.session)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className={`${tf} text-sm`}>
                      ประเมินแล้ว <b className="text-[#f2c62e]">{done}</b> / {e.entries.length}
                    </span>
                    <EventStatusPill status={e.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-6">
          <Empty>ยังไม่ได้รับมอบหมายอีเวนต์ — ติดต่อเจ้าหน้าที่ Talent ID</Empty>
        </div>
      )}
    </>
  );
}
