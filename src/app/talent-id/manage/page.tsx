import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Card, Empty, EventStatusPill, PageHead, Stat, T } from "@/components/talent-id/TidUi";

// ภาพรวม (COMMAND CENTRE): ตัวเลขของฐานข้อมูลที่เลือก · ขั้นตอนการทำงาน · อีเวนต์ล่าสุด · งานที่ต้องทำ
const FLOW = [
  ["01 เปิดรับสมัคร", "/talent-id/manage/events"],
  ["02 ปิดรับ / ตรวจรายชื่อ", "/talent-id/manage/applicants"],
  ["03 ประกาศผู้มีสิทธิ์", "/talent-id/manage/invites"],
  ["04 Check-in", "/talent-id/manage/checkin"],
  ["05 ประเมิน Scout", "/talent-id/manage/scout"],
  ["06 เรียกเข้าแคมป์", "/talent-id/manage/invites"],
] as const;

export default async function TalentDashboard() {
  const gender = await adminGender();
  const live = { gender, status: { not: "DONE" } };
  const [players, openEvents, applied, waiting, events] = await Promise.all([
    prisma.talentPlayer.count({ where: { gender } }),
    prisma.talentEvent.count({ where: { gender, status: "OPEN" } }),
    prisma.talentEntry.count({ where: { status: "APPLIED", event: live } }),
    prisma.talentEntry.count({ where: { status: "SELECTED", event: live } }),
    prisma.talentEvent.findMany({
      where: { gender },
      orderBy: [{ eventDate: "desc" }, { id: "desc" }],
      take: 8,
      include: { _count: { select: { entries: true } } },
    }),
  ]);

  return (
    <>
      <PageHead
        eyebrow="COMMAND CENTRE"
        title="ภาพรวมการดำเนินงาน"
        desc={`ทุกขั้นตอนของการคัดเลือก จัดการได้จากพื้นที่เดียว · ฐานข้อมูล${GENDERS[gender]}`}
        action={
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> สร้างอีเวนต์
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-[13px] xl:grid-cols-4">
        <Stat label="นักกีฬาในฐานข้อมูล" value={players} note="Player ID ทั้งหมด" href="/talent-id/manage/players" />
        <Stat label="อีเวนต์ที่เปิดรับสมัคร" value={openEvents} note="ทุกประเภทกิจกรรม" href="/talent-id/manage/events?status=OPEN" />
        <Stat label="ผู้สมัคร" value={applied} note="รอตรวจรายชื่อ" href="/talent-id/manage/applicants" />
        <Stat label="รอยืนยันสิทธิ์" value={waiting} note="คำเชิญที่ส่งแล้ว" href="/talent-id/manage/invites" />
      </div>

      <Card title="ขั้นตอนการทำงาน" action={<span className="text-xs text-[#9aa2a7]">Workflow</span>} className="mt-[15px]">
        <div className="flex flex-wrap items-center gap-2.5">
          {FLOW.map(([label, href], i) => (
            <span key={label} className="flex items-center gap-2.5">
              {i > 0 && <span aria-hidden className="text-[#9aa2a7]">→</span>}
              <Link href={href} className="inline-flex rounded-full bg-[#39331f] px-2.5 py-1 text-[11px] text-[#f2c62e] transition-colors hover:bg-[#4a4126]">
                {label}
              </Link>
            </span>
          ))}
        </div>
      </Card>

      <Card
        title="อีเวนต์ล่าสุด"
        className="mt-[15px]"
        action={
          <Link href="/talent-id/manage/events" className={T.btn2}>
            ดูอีเวนต์ทั้งหมด
          </Link>
        }
      >
        {events.length ? (
          <ul>
            {events.map((e) => (
              <li key={e.id} className="border-b border-[#343a3e] last:border-0">
                <Link href={`/talent-id/manage/events/${e.id}`} className="group flex flex-wrap items-center justify-between gap-2.5 py-[11px]">
                  <span className="min-w-0">
                    <b className="block truncate transition-colors group-hover:text-[#f2c62e]">{e.name}</b>
                    <span className="block text-[11px] text-[#9aa2a7]">
                      {e.ageGroup} · {thDate(e.eventDate)} · {sessionLabel(e.session)} · {e._count.entries} รายชื่อ
                    </span>
                  </span>
                  <EventStatusPill status={e.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>ยังไม่มีอีเวนต์ของฐานข้อมูล{GENDERS[gender]}</Empty>
        )}
      </Card>

      <Card title="งานที่ต้องทำ" className="mt-[15px]">
        <div className="flex flex-wrap gap-2.5">
          <Link href="/talent-id/manage/applicants" className={T.btn2}>
            ตรวจผู้สมัคร {applied > 0 && <span className="rounded-full bg-[#f2c62e] px-1.5 text-[10px] font-bold text-[#171717]">{applied}</span>}
          </Link>
          <Link href="/talent-id/manage/invites" className={T.btn2}>
            จัดการคำเชิญ {waiting > 0 && <span className="rounded-full bg-[#f2c62e] px-1.5 text-[10px] font-bold text-[#171717]">{waiting}</span>}
          </Link>
          <Link href="/talent-id/manage/teams" className={T.btn2}>
            จัดทีม / พิมพ์ใบรายชื่อ
          </Link>
          <Link href="/talent-id/manage/checkin" className={T.btn2}>
            สแกนลงทะเบียน
          </Link>
          <Link href="/talent-id/manage/players/new" className={T.btn2}>
            เพิ่มนักกีฬา <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Card>
    </>
  );
}
