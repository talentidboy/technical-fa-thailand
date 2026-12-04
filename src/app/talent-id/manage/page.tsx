import Link from "next/link";
import { ArrowRight, CalendarRange, ClipboardCheck, Hourglass, Plus, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { EVENT_FLOW, GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Empty, EventStatusPill, PageHead, Stat, T, tf } from "@/components/talent-id/TidUi";

// ภาพรวม: ตัวเลขของฐานข้อมูลที่เลือก (ชาย/หญิง) · อีเวนต์ที่กำลังดำเนินการ · ทางลัด
export default async function TalentDashboard() {
  const gender = await adminGender();
  const [players, openEvents, applied, waiting, events] = await Promise.all([
    prisma.talentPlayer.count({ where: { gender } }),
    prisma.talentEvent.count({ where: { gender, status: "OPEN" } }),
    prisma.talentEntry.count({ where: { status: "APPLIED", event: { gender, status: { not: "DONE" } } } }),
    prisma.talentEntry.count({ where: { status: "SELECTED", event: { gender, status: { not: "DONE" } } } }),
    prisma.talentEvent.findMany({
      where: { gender, status: { not: "DONE" } },
      orderBy: [{ eventDate: "asc" }, { id: "desc" }],
      take: 10,
      include: { _count: { select: { entries: true } } },
    }),
  ]);

  return (
    <>
      <PageHead
        eyebrow={`ภาพรวม · ${GENDERS[gender]}`}
        title="Talent ID"
        desc="สร้างอีเวนต์ จัดการรายชื่อ จัดทีม ลงทะเบียนหน้างาน และประเมิน — ทำขั้นไหนก่อนก็ได้"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/talent-id/manage/players/new" className={T.btn2}>
              <Users className="h-4 w-4" /> เพิ่มนักกีฬา
            </Link>
            <Link href="/talent-id/manage/events/new" className={T.btn}>
              <Plus className="h-4 w-4" /> สร้างอีเวนต์
            </Link>
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat accent icon={Users} label="นักกีฬาในฐานข้อมูล" value={players} note="Player ID ทั้งหมด" href="/talent-id/manage/players" />
        <Stat icon={CalendarRange} label="อีเวนต์เปิดรับสมัคร" value={openEvents} href="/talent-id/manage/events?status=OPEN" />
        <Stat icon={ClipboardCheck} label="ผู้สมัครรอตรวจรายชื่อ" value={applied} note="สถานะ สมัครแล้ว" />
        <Stat icon={Hourglass} label="รอนักกีฬายืนยันสิทธิ์" value={waiting} note="ได้สิทธิ์ / ได้รับคำเชิญ" />
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className={`${tf} text-lg font-bold`}>อีเวนต์ที่กำลังดำเนินการ</h2>
          <Link href="/talent-id/manage/events" className="inline-flex items-center gap-1 text-sm font-semibold text-[#8a6200] hover:underline">
            ทั้งหมด <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {events.length ? (
          <ul className={`${T.card} divide-y divide-[#eef0f2] overflow-hidden`}>
            {events.map((e) => {
              const step = EVENT_FLOW.indexOf(e.status as (typeof EVENT_FLOW)[number]);
              return (
                <li key={e.id}>
                  <Link href={`/talent-id/manage/events/${e.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-[#fffbea]">
                    <span className={`${tf} grid h-12 w-16 flex-none place-items-center rounded-xl bg-[#23272b] text-lg font-bold text-[#f2c62e]`}>{e.ageGroup}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{e.name}</span>
                      <span className="block truncate text-xs text-[#5b6470]">
                        {kindLabel(e.kind)} · {thDate(e.eventDate)} · {sessionLabel(e.session)} · {e._count.entries} รายชื่อ
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="hidden gap-1 sm:flex" aria-hidden>
                        {EVENT_FLOW.map((s, i) => (
                          <span key={s} className={`h-1.5 w-6 rounded-full ${i <= step ? "bg-[#f2c62e]" : "bg-[#e3e6ea]"}`} />
                        ))}
                      </span>
                      <EventStatusPill status={e.status} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>ยังไม่มีอีเวนต์ของฐานข้อมูล{GENDERS[gender]} — กด &quot;สร้างอีเวนต์&quot; เพื่อเริ่ม</Empty>
        )}
      </section>
    </>
  );
}
