import Link from "next/link";
import { Plus } from "lucide-react";
import { requireArea } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS } from "@/lib/talent-id/constants";
import { eventCounts } from "@/lib/talent-id/event-hub";
import { EventBox } from "@/components/talent-id/EventBox";
import { Empty, FilterTabs, PageHead, T } from "@/components/talent-id/TidUi";

// อีเวนต์: 1 อีเวนต์ = 1 กล่อง บอกขั้นต่อไปของแต่ละอีเวนต์ · แยกแค่ กำลังทำ / จบแล้ว
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireArea("talent");
  const gender = await adminGender();
  const past = (await searchParams).view === "done";
  const [events, live, done] = await Promise.all([
    prisma.talentEvent.findMany({
      where: { gender, status: past ? "DONE" : { not: "DONE" } },
      orderBy: [{ eventDate: past ? { sort: "desc", nulls: "last" } : { sort: "asc", nulls: "last" } }, { id: "desc" }],
    }),
    prisma.talentEvent.count({ where: { gender, status: { not: "DONE" } } }),
    prisma.talentEvent.count({ where: { gender, status: "DONE" } }),
  ]);
  const numbers = await eventCounts(events.map((e) => e.id));

  return (
    <>
      <PageHead
        title={`อีเวนต์${GENDERS[gender]}`}
        desc="กดที่กล่องเพื่อทำงานของอีเวนต์นั้น"
        action={
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> สร้างอีเวนต์
          </Link>
        }
      />
      <FilterTabs
        items={[
          { href: "?", label: "กำลังทำ", active: !past, count: live },
          { href: "?view=done", label: "จบแล้ว", active: past, count: done },
        ]}
      />
      {events.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((e) => (
            <EventBox key={e.id} ev={e} c={numbers.get(e.id)!} />
          ))}
        </div>
      ) : (
        <Empty>{past ? "ยังไม่มีอีเวนต์ที่จบแล้ว" : `ยังไม่มีอีเวนต์${GENDERS[gender]}ที่กำลังทำ — กดสร้างอีเวนต์ หรือสลับชาย/หญิงที่มุมขวาบน`}</Empty>
      )}
    </>
  );
}
