import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS } from "@/lib/talent-id/constants";
import { eventCounts } from "@/lib/talent-id/event-hub";
import { EventBox, NewEventBox } from "@/components/talent-id/EventBox";
import { Figures, PageHead, T } from "@/components/talent-id/TidUi";

// ภาพรวม: ตัวเลขของฐานข้อมูลที่เลือก (แถวเดียว) · อีเวนต์ที่ยังไม่จบเป็นกล่อง (กล่องบอกขั้นต่อไปของแต่ละอีเวนต์)
export default async function TalentDashboard() {
  await requireArea("talent");
  const gender = await adminGender();
  const live = { gender, status: { not: "DONE" } };
  const [players, openEvents, applied, waiting, events] = await Promise.all([
    prisma.talentPlayer.count({ where: { gender } }),
    prisma.talentEvent.count({ where: { gender, status: "OPEN" } }),
    prisma.talentEntry.count({ where: { status: "APPLIED", event: live } }),
    prisma.talentEntry.count({ where: { status: "SELECTED", event: live } }),
    prisma.talentEvent.findMany({ where: live, orderBy: [{ eventDate: { sort: "asc", nulls: "last" } }, { id: "desc" }], take: 5 }),
  ]);
  const numbers = await eventCounts(events.map((e) => e.id));

  return (
    <>
      <PageHead
        title="ภาพรวม"
        desc={`ฐานข้อมูลนักกีฬา${GENDERS[gender]} · สลับชาย/หญิงได้ที่มุมขวาบน`}
        action={
          <Link href="/talent-id/manage/players/new" className={T.btn2}>
            <UserPlus className="h-4 w-4" /> เพิ่มนักกีฬา
          </Link>
        }
      />
      <Figures
        items={[
          { label: "นักกีฬาในฐานข้อมูล", value: players, href: "/talent-id/manage/players" },
          { label: "อีเวนต์ที่เปิดรับสมัคร", value: openEvents, href: "/talent-id/manage/events?status=OPEN" },
          { label: "ผู้สมัครรอตรวจ", value: applied, href: "/talent-id/manage/events" },
          { label: "คำเชิญรอตอบรับ", value: waiting, href: "/talent-id/manage/events" },
        ]}
      />

      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">อีเวนต์ที่กำลังดำเนินการ</h3>
        <Link href="/talent-id/manage/events" className="inline-flex min-h-10 items-center text-sm text-tid-muted underline decoration-tid-underline underline-offset-4 hover:text-tid-text">
          อีเวนต์ทั้งหมด
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {events.map((e) => (
          <EventBox key={e.id} ev={e} c={numbers.get(e.id)!} />
        ))}
        <NewEventBox />
      </div>
    </>
  );
}
