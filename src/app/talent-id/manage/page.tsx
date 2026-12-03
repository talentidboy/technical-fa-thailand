import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Empty, EventStatusPill, PageHead, Stat, T, tf } from "@/components/talent-id/TidUi";

// ภาพรวม (Command Centre): ตัวเลขของฐานข้อมูลที่เลือก (ชาย/หญิง) · ขั้นตอนการทำงาน · อีเวนต์ที่กำลังดำเนินการ · งานที่ต้องทำ
const FLOW = ["เปิดรับสมัคร", "ปิดรับ · ตรวจรายชื่อ", "ประกาศผู้มีสิทธิ์", "จัดทีม · พิมพ์ใบ", "ลงทะเบียนหน้างาน", "ประเมิน Scout", "เรียกเข้าแคมป์"];

export default async function TalentDashboard() {
  const gender = await adminGender();
  const [players, openEvents, applied, waiting, events] = await Promise.all([
    prisma.talentPlayer.count({ where: { gender } }),
    prisma.talentEvent.count({ where: { gender, status: "OPEN" } }),
    prisma.talentEntry.count({ where: { status: "APPLIED", event: { gender, status: { in: ["OPEN", "CLOSED"] } } } }),
    prisma.talentEntry.count({ where: { status: "SELECTED", event: { gender, status: { not: "DONE" } } } }),
    prisma.talentEvent.findMany({
      where: { gender, status: { not: "DONE" } },
      orderBy: [{ eventDate: "asc" }, { id: "desc" }],
      take: 8,
      include: { _count: { select: { entries: true } } },
    }),
  ]);

  return (
    <>
      <PageHead
        eyebrow="Command Centre"
        title={`ภาพรวมการดำเนินงาน · ${GENDERS[gender]}`}
        desc="ทุกขั้นตอนของการคัดเลือก จัดการได้จากที่เดียว"
        action={
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> สร้างอีเวนต์
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="นักกีฬาในฐานข้อมูล" value={players} note="Player ID ทั้งหมด" href="/talent-id/manage/players" />
        <Stat label="อีเวนต์ที่เปิดรับสมัคร" value={openEvents} note="ทุกประเภทกิจกรรม" href="/talent-id/manage/events" />
        <Stat label="ผู้สมัครรอตรวจรายชื่อ" value={applied} note="สถานะ สมัครแล้ว" />
        <Stat label="รอนักกีฬายืนยันสิทธิ์" value={waiting} note="ได้สิทธิ์ / ได้รับคำเชิญ" />
      </div>

      <section className={`${T.card} mt-4 p-5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold">ขั้นตอนการทำงาน</h2>
          <span className={`text-xs ${T.muted}`}>Workflow</span>
        </div>
        <ol className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-full bg-[#39331f] px-3 py-1.5 font-semibold text-[#f2c62e]">
                <span className={tf}>{String(i + 1).padStart(2, "0")}</span> {f}
              </span>
              {i < FLOW.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-[#5f686d]" />}
            </li>
          ))}
        </ol>
      </section>

      <section className={`${T.card} mt-4 p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">อีเวนต์ที่กำลังดำเนินการ</h2>
          <Link href="/talent-id/manage/events" className={T.btn2}>
            ดูอีเวนต์ทั้งหมด
          </Link>
        </div>
        {events.length ? (
          <ul className="mt-3 divide-y divide-[#2b3033]">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/talent-id/manage/events/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition-colors hover:text-[#f2c62e]">
                  <span className="min-w-0">
                    <span className="block font-semibold">{e.name}</span>
                    <span className={`block text-xs ${T.muted}`}>
                      {kindLabel(e.kind)} · {e.ageGroup} · {thDate(e.eventDate)} · {sessionLabel(e.session)} · {e._count.entries} รายชื่อ
                    </span>
                  </span>
                  <EventStatusPill status={e.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <Empty>ยังไม่มีอีเวนต์ของฐานข้อมูล{GENDERS[gender]} — กด &quot;สร้างอีเวนต์&quot; เพื่อเริ่ม</Empty>
          </div>
        )}
      </section>
    </>
  );
}
