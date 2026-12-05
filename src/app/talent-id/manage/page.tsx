import Link from "next/link";
import { ChevronRight, ClipboardList, Flag, Mail, Plus, ScanLine, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Card, Empty, EventStatusPill, Figures, PageHead, T } from "@/components/talent-id/TidUi";

// ภาพรวม: ตัวเลขของฐานข้อมูลที่เลือก (แถวเดียว) · อีเวนต์ล่าสุด (ตาราง) · ทางลัดงานที่ทำบ่อย พร้อมจำนวนที่รออยู่
export default async function TalentDashboard() {
  const gender = await adminGender();
  const live = { gender, status: { not: "DONE" } };
  const [players, openEvents, applied, waiting, events] = await Promise.all([
    prisma.talentPlayer.count({ where: { gender } }),
    prisma.talentEvent.count({ where: { gender, status: "OPEN" } }),
    prisma.talentEntry.count({ where: { status: "APPLIED", event: live } }),
    prisma.talentEntry.count({ where: { status: "SELECTED", event: live } }),
    prisma.talentEvent.findMany({ where: { gender }, orderBy: [{ eventDate: "desc" }, { id: "desc" }], take: 8, include: { _count: { select: { entries: true } } } }),
  ]);

  const shortcuts = [
    { href: "/talent-id/manage/applicants", label: "ตรวจผู้สมัคร", count: applied, icon: ClipboardList },
    { href: "/talent-id/manage/invites", label: "ติดตามคำเชิญ", count: waiting, icon: Mail },
    { href: "/talent-id/manage/teams", label: "จัดทีม / พิมพ์ใบรายชื่อ", icon: Flag },
    { href: "/talent-id/manage/checkin", label: "สแกนลงทะเบียนหน้างาน", icon: ScanLine },
    { href: "/talent-id/manage/players/new", label: "เพิ่มนักกีฬา", icon: UserPlus },
  ];

  return (
    <>
      <PageHead
        title="ภาพรวม"
        desc={`ฐานข้อมูลนักกีฬา${GENDERS[gender]} · สลับชาย/หญิงได้ที่มุมขวาบน`}
        action={
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> สร้างอีเวนต์
          </Link>
        }
      />
      <Figures
        items={[
          { label: "นักกีฬาในฐานข้อมูล", value: players, href: "/talent-id/manage/players" },
          { label: "อีเวนต์ที่เปิดรับสมัคร", value: openEvents, href: "/talent-id/manage/events?status=OPEN" },
          { label: "ผู้สมัครรอตรวจ", value: applied, href: "/talent-id/manage/applicants" },
          { label: "คำเชิญรอตอบรับ", value: waiting, href: "/talent-id/manage/invites" },
        ]}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Card
          title="อีเวนต์ล่าสุด"
          action={
            <Link href="/talent-id/manage/events" className="inline-flex min-h-10 items-center text-sm text-[#9aa2a7] underline decoration-[#4a5156] underline-offset-4 hover:text-[#f5f5f1]">
              ดูทั้งหมด
            </Link>
          }
        >
          {events.length ? (
            <div className="-mx-5 -mb-5 overflow-x-auto">
              <table className="w-full border-collapse md:min-w-[560px]">
                <thead>
                  <tr>
                    <th className={`${T.th} pl-5`}>อีเวนต์</th>
                    <th className={`${T.th} ${T.wide}`}>รุ่น</th>
                    <th className={`${T.th} ${T.wide}`}>วันคัดเลือก</th>
                    <th className={`${T.th} ${T.wide} text-right`}>รายชื่อ</th>
                    <th className={`${T.th} pr-5`}>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((e) => (
                    <tr key={e.id} className={`${T.tr} [&:last-child>td]:border-0`}>
                      <td className={`${T.td} pl-5`}>
                        <Link href={`/talent-id/manage/events/${e.id}`} className={T.link}>
                          {e.name}
                        </Link>
                        <span className={T.onPhone}>
                          {e.ageGroup} · {thDate(e.eventDate)} · {e._count.entries} รายชื่อ
                        </span>
                      </td>
                      <td className={`${T.td} ${T.wide}`}>{e.ageGroup}</td>
                      <td className={`${T.td} ${T.wide} text-[#c2c7c8]`}>
                        {thDate(e.eventDate)} · {sessionLabel(e.session)}
                      </td>
                      <td className={`${T.td} ${T.wide} text-right`}>{e._count.entries}</td>
                      <td className={`${T.td} pr-5`}>
                        <EventStatusPill status={e.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>ยังไม่มีอีเวนต์ของฐานข้อมูล{GENDERS[gender]}</Empty>
          )}
        </Card>

        <Card title="ทางลัด" className="h-fit">
          <ul className="-mx-2">
            {shortcuts.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm transition-colors hover:bg-[#1b1f21]">
                  <c.icon aria-hidden className="h-4 w-4 flex-none text-[#8b9499]" />
                  <span className="flex-1">{c.label}</span>
                  {c.count ? <span className="rounded-full bg-[#f2c62e] px-2 text-xs font-bold leading-5 text-[#171717]">{c.count}</span> : null}
                  <ChevronRight aria-hidden className="h-4 w-4 text-[#5c656a]" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
