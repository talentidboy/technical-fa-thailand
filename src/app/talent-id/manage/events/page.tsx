import { requireArea } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { EVENT_STATUS, GENDERS } from "@/lib/talent-id/constants";
import { eventCounts } from "@/lib/talent-id/event-hub";
import { EventBox, NewEventBox } from "@/components/talent-id/EventBox";
import { FilterTabs, PageHead } from "@/components/talent-id/TidUi";

// อีเวนต์: 1 อีเวนต์ = 1 กล่อง (กล่องแรกคือสร้างอีเวนต์ใหม่) · กรองตามสถานะ · อีเวนต์ที่ยังไม่จบอยู่ก่อน
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireArea("talent");
  const gender = await adminGender();
  const { status } = await searchParams;
  const [events, counts] = await Promise.all([
    prisma.talentEvent.findMany({
      where: { gender, ...(status && status in EVENT_STATUS ? { status } : {}) },
      orderBy: [{ eventDate: "desc" }, { id: "desc" }],
    }),
    prisma.talentEvent.groupBy({ by: ["status"], where: { gender }, _count: true }),
  ]);
  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const total = counts.reduce((a, c) => a + c._count, 0);
  const sorted = [...events.filter((e) => e.status !== "DONE"), ...events.filter((e) => e.status === "DONE")];
  const numbers = await eventCounts(sorted.map((e) => e.id));

  return (
    <>
      <PageHead title="อีเวนต์" desc={`ฐานข้อมูล${GENDERS[gender]} · กดที่กล่องเพื่อจัดการอีเวนต์นั้น — ผู้สมัคร เรียกตัว จัดทีม ลงทะเบียน ประเมิน อยู่ในกล่องเดียวกัน`} />
      <FilterTabs
        items={[
          { href: "?", label: "ทั้งหมด", active: !status, count: total },
          ...Object.entries(EVENT_STATUS).map(([k, v]) => ({ href: `?status=${k}`, label: v.label, active: status === k, count: byStatus[k] ?? 0 })),
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <NewEventBox />
        {sorted.map((e) => (
          <EventBox key={e.id} ev={e} c={numbers.get(e.id)!} />
        ))}
      </div>
      {!sorted.length && status && <p className="mt-4 text-sm text-tid-muted">ไม่มีอีเวนต์ในสถานะนี้</p>}
    </>
  );
}
